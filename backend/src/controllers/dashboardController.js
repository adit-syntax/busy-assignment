import { env } from '../config/env.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { MaintenanceRequest, REQUEST_STATUSES } from '../models/MaintenanceRequest.js';
import { RentPayment } from '../models/RentPayment.js';
import { Unit } from '../models/Unit.js';
import { ROLES, User } from '../models/User.js';
import { getLastNWeekBuckets, getMonthKey, isPastGracePeriod } from '../utils/dateUtils.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const currentMonth = getMonthKey(now);
  const weekBuckets = getLastNWeekBuckets(8, now);
  const thisWeekStart = weekBuckets[weekBuckets.length - 1].start;
  const eightWeeksAgo = weekBuckets[0].start;

  const isContractor = req.user.role === ROLES.CONTRACTOR;
  const requestMatch = isContractor ? { assignedContractorIds: req.user._id } : {};

  const [openRequests, resolvedThisWeek, statusAgg, resolvedHistory] = await Promise.all([
    MaintenanceRequest.countDocuments({ ...requestMatch, status: { $ne: REQUEST_STATUSES.RESOLVED } }),
    MaintenanceRequest.countDocuments({
      ...requestMatch,
      status: REQUEST_STATUSES.RESOLVED,
      resolvedAt: { $gte: thisWeekStart },
    }),
    MaintenanceRequest.aggregate([
      { $match: requestMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    MaintenanceRequest.find({
      ...requestMatch,
      resolvedAt: { $gte: eightWeeksAgo },
    })
      .select('resolvedAt')
      .lean(),
  ]);

  const byStatus = {
    REPORTED: 0,
    TRIAGED: 0,
    SCHEDULED: 0,
    RESOLVED: 0,
  };
  for (const row of statusAgg) {
    byStatus[row._id] = row.count;
  }

  for (const item of resolvedHistory) {
    const resolvedTime = new Date(item.resolvedAt).getTime();
    const bucket = weekBuckets.find(
      (b) => resolvedTime >= b.start.getTime() && resolvedTime < b.end.getTime()
    );
    if (bucket) {
      bucket.count += 1;
    }
  }

  const resolvedPerWeek = weekBuckets.map((b) => ({
    week: b.label,
    count: b.count,
  }));

  if (isContractor) {
    return res.json({
      role: ROLES.CONTRACTOR,
      kpis: {
        openRequests,
        resolvedThisWeek,
      },
      byStatus,
      resolvedPerWeek,
    });
  }

  // Manager-only portfolio rent + contractor breakdown
  const [activeUnits, monthPayments, contractors, contractorCounts, unassignedCount] =
    await Promise.all([
      Unit.find({ isArchived: false }).select('_id monthlyRent').lean(),
      RentPayment.aggregate([
        { $match: { month: currentMonth } },
        { $group: { _id: '$unitId', paidTotal: { $sum: '$amount' } } },
      ]),
      User.find({ role: ROLES.CONTRACTOR }).select('name email').sort({ name: 1 }).lean(),
      MaintenanceRequest.aggregate([
        { $unwind: '$assignedContractorIds' },
        { $group: { _id: '$assignedContractorIds', count: { $sum: 1 } } },
      ]),
      MaintenanceRequest.countDocuments({ assignedContractorIds: { $size: 0 } }),
    ]);

  const paidByUnit = new Map(monthPayments.map((p) => [p._id.toString(), p.paidTotal]));
  const rentCollectedThisMonth = monthPayments.reduce((sum, p) => sum + p.paidTotal, 0);

  let overdueUnits = 0;
  if (isPastGracePeriod(currentMonth, now, env.rentGraceDays)) {
    for (const u of activeUnits) {
      const paid = paidByUnit.get(u._id.toString()) || 0;
      if (paid < u.monthlyRent) {
        overdueUnits += 1;
      }
    }
  }

  const countMap = new Map(contractorCounts.map((c) => [c._id.toString(), c.count]));
  const byContractor = contractors.map((c) => ({
    contractorId: c._id.toString(),
    name: c.name,
    count: countMap.get(c._id.toString()) || 0,
  }));
  byContractor.push({ contractorId: null, name: 'Unassigned', count: unassignedCount });

  return res.json({
    role: ROLES.MANAGER,
    month: currentMonth,
    kpis: {
      openRequests,
      overdueUnits,
      resolvedThisWeek,
      rentCollectedThisMonth,
    },
    byStatus,
    byContractor,
    resolvedPerWeek,
  });
});
