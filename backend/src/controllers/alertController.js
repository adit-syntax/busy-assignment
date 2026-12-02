import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { AlertDismissal } from '../models/AlertDismissal.js';
import { RentPayment } from '../models/RentPayment.js';
import { Unit } from '../models/Unit.js';
import { getMonthKey, isPastGracePeriod } from '../utils/dateUtils.js';

export async function computeActiveRentAlerts(now = new Date(), graceDays = env.rentGraceDays) {
  const currentMonth = getMonthKey(now);
  if (!isPastGracePeriod(currentMonth, now, graceDays)) {
    return { month: currentMonth, alerts: [] };
  }

  const units = await Unit.find({ isArchived: false }).sort({ unitNumber: 1 }).lean();
  if (units.length === 0) {
    return { month: currentMonth, alerts: [] };
  }

  const unitIds = units.map((u) => u._id);

  const [paymentsAgg, dismissals] = await Promise.all([
    RentPayment.aggregate([
      { $match: { unitId: { $in: unitIds }, month: currentMonth } },
      { $group: { _id: '$unitId', paidTotal: { $sum: '$amount' } } },
    ]),
    AlertDismissal.find({ unitId: { $in: unitIds }, month: currentMonth }).lean(),
  ]);

  const paidMap = new Map(paymentsAgg.map((p) => [p._id.toString(), p.paidTotal]));
  const dismissedSet = new Set(dismissals.map((d) => d.unitId.toString()));

  const alerts = [];
  for (const u of units) {
    const idStr = u._id.toString();
    const paidTotal = paidMap.get(idStr) || 0;
    if (paidTotal < u.monthlyRent && !dismissedSet.has(idStr)) {
      alerts.push({
        unitId: idStr,
        unitNumber: u.unitNumber,
        address: u.address,
        tenantName: u.tenantName,
        monthlyRent: u.monthlyRent,
        paidAmount: paidTotal,
        shortfall: Number((u.monthlyRent - paidTotal).toFixed(2)),
        month: currentMonth,
      });
    }
  }

  return { month: currentMonth, alerts };
}

export const listAlerts = asyncHandler(async (_req, res) => {
  const result = await computeActiveRentAlerts();
  res.json({
    month: result.month,
    count: result.alerts.length,
    alerts: result.alerts,
  });
});

export const getAlertsCount = asyncHandler(async (_req, res) => {
  const result = await computeActiveRentAlerts();
  res.json({ month: result.month, count: result.alerts.length });
});

export const dismissAlert = asyncHandler(async (req, res) => {
  const unit = await Unit.findById(req.params.unitId);
  if (!unit) {
    throw new AppError('Unit not found.', 404);
  }

  const month =
    typeof req.body?.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(req.body.month)
      ? req.body.month
      : getMonthKey();

  await AlertDismissal.findOneAndUpdate(
    { unitId: unit._id, month },
    {
      $setOnInsert: {
        unitId: unit._id,
        month,
        dismissedBy: req.user._id,
        dismissedAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  res.json({ message: 'Alert dismissed for this month.', unitId: unit._id.toString(), month });
});
