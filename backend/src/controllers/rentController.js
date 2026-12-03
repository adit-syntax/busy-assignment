import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { RentPayment } from '../models/RentPayment.js';
import { Unit } from '../models/Unit.js';
import { toCsv } from '../utils/csv.js';
import { computeRentStatus, getMonthKey } from '../utils/dateUtils.js';

const bulkRentSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be YYYY-MM'),
  entries: z
    .array(
      z.object({
        unitIdentifier: z.string().trim().min(1, 'Unit identifier is required'),
        amount: z.coerce.number().positive('Amount must be greater than 0'),
      })
    )
    .min(1, 'Provide at least one rent entry'),
});

export const bulkRecordRent = asyncHandler(async (req, res) => {
  const { month, entries } = bulkRentSchema.parse(req.body);

  const seen = new Set();
  const duplicates = new Set();
  for (const entry of entries) {
    const key = entry.unitIdentifier.toLowerCase().trim();
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  if (duplicates.size > 0) {
    throw new AppError(
      `Duplicate unit identifiers in one batch: ${[...duplicates].join(', ')}. Each unit can appear once per upload.`,
      400
    );
  }

  const units = await Unit.find().lean();
  const unitByNumber = new Map(units.map((u) => [u.unitNumber.toLowerCase().trim(), u]));

  const rows = [];
  const payments = [];
  const summary = {
    total: entries.length,
    matched: 0,
    underpaid: 0,
    overpaid: 0,
    unmatched: 0,
  };

  for (const entry of entries) {
    const key = entry.unitIdentifier.toLowerCase().trim();
    const unit = unitByNumber.get(key);

    if (!unit) {
      summary.unmatched += 1;
      rows.push({
        unitIdentifier: entry.unitIdentifier,
        amountReceived: entry.amount,
        monthlyRent: null,
        tenantName: null,
        classification: 'unmatched',
        recorded: false,
      });
      continue;
    }

    let classification = 'matched';
    if (entry.amount < unit.monthlyRent) {
      classification = 'underpaid';
    } else if (entry.amount > unit.monthlyRent) {
      classification = 'overpaid';
    }

    summary[classification] += 1;
    payments.push({
      unitId: unit._id,
      month,
      amount: entry.amount,
      recordedBy: req.user._id,
      note: 'Bulk rent import',
    });
    rows.push({
      unitIdentifier: unit.unitNumber,
      unitId: unit._id.toString(),
      amountReceived: entry.amount,
      monthlyRent: unit.monthlyRent,
      tenantName: unit.tenantName,
      classification,
      recorded: true,
    });
  }

  if (payments.length > 0) {
    await RentPayment.insertMany(payments, { ordered: true });
  }

  res.status(201).json({ month, summary, rows });
});

export const exportRentRollCsv = asyncHandler(async (req, res) => {
  const month =
    typeof req.query.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month)
      ? req.query.month
      : getMonthKey();

  const units = await Unit.find({ isArchived: false }).sort({ unitNumber: 1 }).lean();
  const unitIds = units.map((u) => u._id);

  const paymentsAgg = await RentPayment.aggregate([
    { $match: { unitId: { $in: unitIds }, month } },
    { $group: { _id: '$unitId', paidTotal: { $sum: '$amount' } } },
  ]);
  const paidMap = new Map(paymentsAgg.map((p) => [p._id.toString(), p.paidTotal]));
  const now = new Date();

  const headers = [
    'Unit Number',
    'Address',
    'Tenant Name',
    'Monthly Rent',
    'Amount Paid',
    'Month',
    'Payment Status',
  ];

  const csvRows = units.map((u) => {
    const paid = paidMap.get(u._id.toString()) || 0;
    const status = computeRentStatus(u.monthlyRent, paid, month, now, env.rentGraceDays);
    return [u.unitNumber, u.address, u.tenantName, u.monthlyRent, paid, month, status];
  });

  const csvContent = toCsv(headers, csvRows);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="rent-roll-${month}.csv"`);
  res.status(200).send(csvContent);
});
