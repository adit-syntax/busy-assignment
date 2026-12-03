import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { EVENT_TYPES, MaintenanceEvent } from '../models/MaintenanceEvent.js';
import {
  MaintenanceRequest,
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
} from '../models/MaintenanceRequest.js';
import { Unit } from '../models/Unit.js';
import { ROLES, User } from '../models/User.js';
import { validateStatusTransition } from '../services/requestLifecycle.js';

const createRequestSchema = z.object({
  unitId: z.string().min(1, 'Unit is required'),
  description: z.string().trim().min(3, 'Description must be at least 3 characters').max(2000),
  priority: z.enum(Object.values(REQUEST_PRIORITIES)).default(REQUEST_PRIORITIES.MEDIUM),
});

const editRequestSchema = z
  .object({
    description: z.string().trim().min(3, 'Description must be at least 3 characters').max(2000).optional(),
    priority: z.enum(Object.values(REQUEST_PRIORITIES)).optional(),
  })
  .strict('Only description and priority can be edited here; contractor assignments must use the assignment endpoint.');

const transitionSchema = z.object({
  status: z.enum(Object.values(REQUEST_STATUSES)),
  note: z.string().trim().max(500).optional(),
});

const assignContractorSchema = z.object({
  contractorId: z.string().min(1, 'contractorId is required'),
});

const addNoteSchema = z.object({
  note: z.string().trim().min(1, 'Note cannot be empty').max(1000),
});

function serializeRequest(doc) {
  const unit = doc.unitId && typeof doc.unitId === 'object' && doc.unitId.unitNumber
    ? {
        id: doc.unitId._id.toString(),
        unitNumber: doc.unitId.unitNumber,
        address: doc.unitId.address,
        isArchived: Boolean(doc.unitId.isArchived),
      }
    : doc.unit
      ? {
          id: doc.unit._id.toString(),
          unitNumber: doc.unit.unitNumber,
          address: doc.unit.address,
          isArchived: Boolean(doc.unit.isArchived),
        }
      : { id: doc.unitId?.toString() };

  const contractorsRaw = doc.assignedContractors || doc.assignedContractorIds || [];
  const assignedContractors = contractorsRaw
    .filter((c) => c && typeof c === 'object' && c.name)
    .map((c) => ({
      id: c._id.toString(),
      name: c.name,
      email: c.email,
    }));

  return {
    id: doc._id.toString(),
    unit,
    description: doc.description,
    priority: doc.priority,
    status: doc.status,
    assignedContractors,
    createdBy: doc.createdBy && typeof doc.createdBy === 'object' && doc.createdBy.name
      ? { id: doc.createdBy._id.toString(), name: doc.createdBy.name, role: doc.createdBy.role }
      : doc.createdBy?.toString(),
    resolvedAt: doc.resolvedAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function assertContractorAccess(requestDoc, user) {
  if (user.role === ROLES.MANAGER) return;
  const isAssigned = (requestDoc.assignedContractorIds || []).some((entry) => {
    const id = entry && entry._id ? entry._id : entry;
    return id && id.toString() === user._id.toString();
  });
  if (!isAssigned) {
    throw new AppError('You can only access maintenance requests assigned to you.', 403);
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const listUnitLookup = asyncHandler(async (_req, res) => {
  // Intentionally omits monthlyRent, tenantName, and payment data so contractors cannot see rent info
  const units = await Unit.find({ isArchived: false })
    .select('unitNumber address')
    .sort({ unitNumber: 1 })
    .lean();

  res.json({
    units: units.map((u) => ({
      id: u._id.toString(),
      unitNumber: u.unitNumber,
      address: u.address,
    })),
  });
});

export const listRequests = asyncHandler(async (req, res) => {
  const {
    search = '',
    unitId = '',
    status = '',
    contractorId = '',
    priority = '',
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query;

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const match = {};

  // Server-enforced RBAC: contractors only see requests assigned to them
  if (req.user.role === ROLES.CONTRACTOR) {
    match.assignedContractorIds = req.user._id;
  } else if (contractorId && mongoose.isValidObjectId(contractorId)) {
    match.assignedContractorIds = new mongoose.Types.ObjectId(contractorId);
  }

  if (unitId && mongoose.isValidObjectId(unitId)) {
    match.unitId = new mongoose.Types.ObjectId(unitId);
  }

  if (status && Object.values(REQUEST_STATUSES).includes(status)) {
    match.status = status;
  }

  if (priority && Object.values(REQUEST_PRIORITIES).includes(priority)) {
    match.priority = priority;
  }

  if (typeof search === 'string' && search.trim().length > 0) {
    match.description = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  const direction = sortOrder === 'asc' ? 1 : -1;
  let sortStage = { createdAt: direction, _id: direction };
  if (sortBy === 'priority') {
    sortStage = { priorityRank: direction, createdAt: -1 };
  } else if (sortBy === 'status') {
    sortStage = { statusRank: direction, createdAt: -1 };
  }

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        priorityRank: {
          $switch: {
            branches: [
              { case: { $eq: ['$priority', 'LOW'] }, then: 1 },
              { case: { $eq: ['$priority', 'MEDIUM'] }, then: 2 },
              { case: { $eq: ['$priority', 'HIGH'] }, then: 3 },
              { case: { $eq: ['$priority', 'URGENT'] }, then: 4 },
            ],
            default: 0,
          },
        },
        statusRank: {
          $switch: {
            branches: [
              { case: { $eq: ['$status', 'REPORTED'] }, then: 1 },
              { case: { $eq: ['$status', 'TRIAGED'] }, then: 2 },
              { case: { $eq: ['$status', 'SCHEDULED'] }, then: 3 },
              { case: { $eq: ['$status', 'RESOLVED'] }, then: 4 },
            ],
            default: 0,
          },
        },
      },
    },
    { $sort: sortStage },
    {
      $facet: {
        metadata: [{ $count: 'totalMatches' }],
        items: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: 'units',
              localField: 'unitId',
              foreignField: '_id',
              as: 'unit',
            },
          },
          { $unwind: { path: '$unit', preserveNullAndEmptyArrays: true } },
          {
            $lookup: {
              from: 'users',
              localField: 'assignedContractorIds',
              foreignField: '_id',
              pipeline: [{ $project: { name: 1, email: 1 } }],
              as: 'assignedContractors',
            },
          },
        ],
      },
    },
  ];

  const [result] = await MaintenanceRequest.aggregate(pipeline);
  const totalMatches = result?.metadata?.[0]?.totalMatches || 0;
  const items = (result?.items || []).map(serializeRequest);

  res.json({
    items,
    totalMatches,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(totalMatches / limit)),
  });
});

export const getRequestById = asyncHandler(async (req, res) => {
  const doc = await MaintenanceRequest.findById(req.params.id)
    .populate('unitId', 'unitNumber address isArchived')
    .populate('assignedContractorIds', 'name email')
    .populate('createdBy', 'name role')
    .lean();

  if (!doc) {
    throw new AppError('Maintenance request not found.', 404);
  }

  assertContractorAccess(doc, req.user);

  const events = await MaintenanceEvent.find({ requestId: doc._id })
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  res.json({
    request: serializeRequest(doc),
    timeline: events.map((ev) => ({
      id: ev._id.toString(),
      eventType: ev.eventType,
      actorName: ev.actorName,
      actorRole: ev.actorRole,
      fromValue: ev.fromValue,
      toValue: ev.toValue,
      targetContractorName: ev.targetContractorName,
      note: ev.note,
      createdAt: ev.createdAt,
    })),
  });
});

export const createRequest = asyncHandler(async (req, res) => {
  const data = createRequestSchema.parse(req.body);
  const unit = await Unit.findById(data.unitId);
  if (!unit) {
    throw new AppError('Unit not found.', 404);
  }

  const created = await MaintenanceRequest.create({
    unitId: unit._id,
    description: data.description,
    priority: data.priority,
    status: REQUEST_STATUSES.REPORTED,
    assignedContractorIds: [],
    createdBy: req.user._id,
  });

  await MaintenanceEvent.create({
    requestId: created._id,
    eventType: EVENT_TYPES.CREATED,
    actorId: req.user._id,
    actorName: req.user.name,
    actorRole: req.user.role,
    toValue: REQUEST_STATUSES.REPORTED,
    note: `Created with priority ${data.priority}`,
  });

  const populated = await MaintenanceRequest.findById(created._id)
    .populate('unitId', 'unitNumber address isArchived')
    .populate('assignedContractorIds', 'name email')
    .populate('createdBy', 'name role')
    .lean();

  res.status(201).json({ request: serializeRequest(populated) });
});

export const updateRequestDetails = asyncHandler(async (req, res) => {
  if ('assignedContractorIds' in req.body || 'assignedContractors' in req.body) {
    throw new AppError('Assigned contractors cannot be edited through this endpoint.', 403);
  }

  const data = editRequestSchema.parse(req.body);
  if (data.description === undefined && data.priority === undefined) {
    throw new AppError('Provide description or priority to update.', 400);
  }

  const doc = await MaintenanceRequest.findById(req.params.id);
  if (!doc) {
    throw new AppError('Maintenance request not found.', 404);
  }

  assertContractorAccess(doc, req.user);

  const changes = [];
  if (data.description !== undefined && data.description !== doc.description) {
    changes.push(`description updated`);
    doc.description = data.description;
  }
  if (data.priority !== undefined && data.priority !== doc.priority) {
    changes.push(`priority ${doc.priority} -> ${data.priority}`);
    doc.priority = data.priority;
  }

  if (changes.length > 0) {
    await doc.save();
    await MaintenanceEvent.create({
      requestId: doc._id,
      eventType: EVENT_TYPES.DETAILS_UPDATED,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: changes.join('; '),
    });
  }

  const populated = await MaintenanceRequest.findById(doc._id)
    .populate('unitId', 'unitNumber address isArchived')
    .populate('assignedContractorIds', 'name email')
    .lean();

  res.json({ request: serializeRequest(populated) });
});

export const transitionRequestStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus, note } = transitionSchema.parse(req.body);

  const doc = await MaintenanceRequest.findById(req.params.id);
  if (!doc) {
    throw new AppError('Maintenance request not found.', 404);
  }

  assertContractorAccess(doc, req.user);
  validateStatusTransition(doc.status, nextStatus, doc.assignedContractorIds);

  const previousStatus = doc.status;
  doc.status = nextStatus;
  if (nextStatus === REQUEST_STATUSES.RESOLVED) {
    doc.resolvedAt = new Date();
  } else if (previousStatus === REQUEST_STATUSES.RESOLVED && nextStatus === REQUEST_STATUSES.TRIAGED) {
    doc.resolvedAt = null;
  }

  await doc.save();

  await MaintenanceEvent.create({
    requestId: doc._id,
    eventType: EVENT_TYPES.STATUS_CHANGED,
    actorId: req.user._id,
    actorName: req.user.name,
    actorRole: req.user.role,
    fromValue: previousStatus,
    toValue: nextStatus,
    note: note || null,
  });

  const populated = await MaintenanceRequest.findById(doc._id)
    .populate('unitId', 'unitNumber address isArchived')
    .populate('assignedContractorIds', 'name email')
    .lean();

  res.json({ request: serializeRequest(populated) });
});

export const assignContractor = asyncHandler(async (req, res) => {
  const { contractorId } = assignContractorSchema.parse(req.body);

  const [doc, contractor] = await Promise.all([
    MaintenanceRequest.findById(req.params.id),
    User.findById(contractorId),
  ]);

  if (!doc) {
    throw new AppError('Maintenance request not found.', 404);
  }
  if (!contractor || contractor.role !== ROLES.CONTRACTOR) {
    throw new AppError('Target user is not a valid maintenance contractor.', 400);
  }

  const alreadyAssigned = doc.assignedContractorIds.some(
    (id) => id.toString() === contractor._id.toString()
  );

  if (!alreadyAssigned) {
    doc.assignedContractorIds.push(contractor._id);
    await doc.save();

    await MaintenanceEvent.create({
      requestId: doc._id,
      eventType: EVENT_TYPES.CONTRACTOR_ASSIGNED,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      targetContractorId: contractor._id,
      targetContractorName: contractor.name,
    });
  }

  const populated = await MaintenanceRequest.findById(doc._id)
    .populate('unitId', 'unitNumber address isArchived')
    .populate('assignedContractorIds', 'name email')
    .lean();

  res.json({ request: serializeRequest(populated) });
});

export const unassignContractor = asyncHandler(async (req, res) => {
  const { contractorId } = req.params;

  const doc = await MaintenanceRequest.findById(req.params.id);
  if (!doc) {
    throw new AppError('Maintenance request not found.', 404);
  }

  const exists = doc.assignedContractorIds.some((id) => id.toString() === contractorId);
  if (!exists) {
    throw new AppError('Contractor is not assigned to this request.', 404);
  }

  const remaining = doc.assignedContractorIds.filter((id) => id.toString() !== contractorId);
  if (doc.status === REQUEST_STATUSES.SCHEDULED && remaining.length === 0) {
    throw new AppError(
      'Cannot remove the last contractor while the request is SCHEDULED. Assign another contractor or reopen first.',
      400
    );
  }

  const contractor = await User.findById(contractorId).select('name').lean();
  doc.assignedContractorIds = remaining;
  await doc.save();

  await MaintenanceEvent.create({
    requestId: doc._id,
    eventType: EVENT_TYPES.CONTRACTOR_UNASSIGNED,
    actorId: req.user._id,
    actorName: req.user.name,
    actorRole: req.user.role,
    targetContractorId: new mongoose.Types.ObjectId(contractorId),
    targetContractorName: contractor?.name || 'Contractor',
  });

  const populated = await MaintenanceRequest.findById(doc._id)
    .populate('unitId', 'unitNumber address isArchived')
    .populate('assignedContractorIds', 'name email')
    .lean();

  res.json({ request: serializeRequest(populated) });
});

export const addRequestNote = asyncHandler(async (req, res) => {
  const { note } = addNoteSchema.parse(req.body);
  const doc = await MaintenanceRequest.findById(req.params.id);
  if (!doc) {
    throw new AppError('Maintenance request not found.', 404);
  }

  assertContractorAccess(doc, req.user);

  const ev = await MaintenanceEvent.create({
    requestId: doc._id,
    eventType: EVENT_TYPES.NOTE_ADDED,
    actorId: req.user._id,
    actorName: req.user.name,
    actorRole: req.user.role,
    note,
  });

  res.status(201).json({
    event: {
      id: ev._id.toString(),
      eventType: ev.eventType,
      actorName: ev.actorName,
      actorRole: ev.actorRole,
      note: ev.note,
      createdAt: ev.createdAt,
    },
  });
});
