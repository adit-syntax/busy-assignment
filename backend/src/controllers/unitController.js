import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { MaintenanceRequest } from '../models/MaintenanceRequest.js';
import { RentPayment } from '../models/RentPayment.js';
import { Unit } from '../models/Unit.js';
import { computeRentStatus, getMonthKey } from '../utils/dateUtils.js';

const createUnitSchema = z.object({
  unitNumber: z.string().trim().min(1, 'Unit number is required'),
  address: z.string().trim().min(2, 'Address is required'),
  monthlyRent: z.coerce.number().positive('Monthly rent must be greater than 0'),
  tenantName: z.string().trim().min(1, 'Tenant name is required'),
});

const updateUnitSchema = createUnitSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  'Provide at least one field to update'
);

const recordPaymentSchema = z.object({
  amount: z.coerce.number().positive('Payment amount must be greater than 0'),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be YYYY-MM'),
  note: z.string().trim().max(500).optional(),
});

export const listUnits = asyncHandler(async (req, res) => {
  const includeArchived = req.query.includeArchived === 'true';
  const archivedOnly = req.query.archived === 'true';
  const month = typeof req.query.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month)
    ? req.query.month
    : getMonthKey();

  const filter = archivedOnly
    ? { isArchived: true }
    : includeArchived
      ? {}
      : { isArchived: false };

  const units = await Unit.find(filter).sort({ unitNumber: 1 }).lean();
  const unitIds = units.map((u) => u._id);

  const paymentsAgg = await RentPayment.aggregate([
    { $match: { unitId: { $in: unitIds }, month } },
    { $group: { _id: '$unitId', paidTotal: { $sum: '$amount' } } },
  ]);

  const paidMap = new Map(paymentsAgg.map((p) => [p._id.toString(), p.paidTotal]));
  const now = new Date();

  const items = units.map((u) => {
    const paidTotal = paidMap.get(u._id.toString()) || 0;
    return {
      id: u._id.toString(),
      unitNumber: u.unitNumber,
      address: u.address,
      monthlyRent: u.monthlyRent,
      tenantName: u.tenantName,
      isArchived: u.isArchived,
      archivedAt: u.archivedAt,
      month,
      paidThisMonth: paidTotal,
      paymentStatus: computeRentStatus(u.monthlyRent, paidTotal, month, now, env.rentGraceDays),
      createdAt: u.createdAt,
    };
  });

  res.json({ units: items, month });
});

export const getUnitById = asyncHandler(async (req, res) => {
  const unit = await Unit.findById(req.params.id).lean();
  if (!unit) {
    throw new AppError('Unit not found.', 404);
  }

  const [payments, requests] = await Promise.all([
    RentPayment.find({ unitId: unit._id })
      .populate('recordedBy', 'name email')
      .sort({ month: -1, createdAt: -1 })
      .lean(),
    MaintenanceRequest.find({ unitId: unit._id })
      .populate('assignedContractorIds', 'name email')
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const currentMonth = getMonthKey();
  const paidThisMonth = payments
    .filter((p) => p.month === currentMonth)
    .reduce((sum, p) => sum + p.amount, 0);

  res.json({
    unit: {
      id: unit._id.toString(),
      unitNumber: unit.unitNumber,
      address: unit.address,
      monthlyRent: unit.monthlyRent,
      tenantName: unit.tenantName,
      isArchived: unit.isArchived,
      archivedAt: unit.archivedAt,
      currentMonth,
      paidThisMonth,
      paymentStatus: computeRentStatus(unit.monthlyRent, paidThisMonth, currentMonth, new Date(), env.rentGraceDays),
    },
    payments: payments.map((p) => ({
      id: p._id.toString(),
      amount: p.amount,
      month: p.month,
      note: p.note,
      recordedBy: p.recordedBy ? { id: p.recordedBy._id.toString(), name: p.recordedBy.name } : null,
      createdAt: p.createdAt,
    })),
    requests: requests.map((r) => ({
      id: r._id.toString(),
      description: r.description,
      priority: r.priority,
      status: r.status,
      assignedContractors: (r.assignedContractorIds || []).map((c) => ({
        id: c._id.toString(),
        name: c.name,
        email: c.email,
      })),
      createdAt: r.createdAt,
      resolvedAt: r.resolvedAt,
    })),
  });
});

export const createUnit = asyncHandler(async (req, res) => {
  const data = createUnitSchema.parse(req.body);
  const unit = await Unit.create(data);
  res.status(201).json({
    unit: {
      id: unit._id.toString(),
      unitNumber: unit.unitNumber,
      address: unit.address,
      monthlyRent: unit.monthlyRent,
      tenantName: unit.tenantName,
      isArchived: unit.isArchived,
    },
  });
});

export const updateUnit = asyncHandler(async (req, res) => {
  const data = updateUnitSchema.parse(req.body);
  const unit = await Unit.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });
  if (!unit) {
    throw new AppError('Unit not found.', 404);
  }
  res.json({
    unit: {
      id: unit._id.toString(),
      unitNumber: unit.unitNumber,
      address: unit.address,
      monthlyRent: unit.monthlyRent,
      tenantName: unit.tenantName,
      isArchived: unit.isArchived,
    },
  });
});

export const archiveUnit = asyncHandler(async (req, res) => {
  const unit = await Unit.findByIdAndUpdate(
    req.params.id,
    { isArchived: true, archivedAt: new Date() },
    { new: true }
  );
  if (!unit) {
    throw new AppError('Unit not found.', 404);
  }
  res.json({ message: 'Unit archived.', unit: { id: unit._id.toString(), isArchived: unit.isArchived } });
});

export const restoreUnit = asyncHandler(async (req, res) => {
  const unit = await Unit.findByIdAndUpdate(
    req.params.id,
    { isArchived: false, archivedAt: null },
    { new: true }
  );
  if (!unit) {
    throw new AppError('Unit not found.', 404);
  }
  res.json({ message: 'Unit restored.', unit: { id: unit._id.toString(), isArchived: unit.isArchived } });
});

export const recordUnitPayment = asyncHandler(async (req, res) => {
  const data = recordPaymentSchema.parse(req.body);
  const unit = await Unit.findById(req.params.id);
  if (!unit) {
    throw new AppError('Unit not found.', 404);
  }

  const payment = await RentPayment.create({
    unitId: unit._id,
    month: data.month,
    amount: data.amount,
    recordedBy: req.user._id,
    note: data.note || '',
  });

  res.status(201).json({
    payment: {
      id: payment._id.toString(),
      unitId: payment.unitId.toString(),
      month: payment.month,
      amount: payment.amount,
      note: payment.note,
      createdAt: payment.createdAt,
    },
  });
});
