import mongoose from 'mongoose';

export const REQUEST_STATUSES = Object.freeze({
  REPORTED: 'REPORTED',
  TRIAGED: 'TRIAGED',
  SCHEDULED: 'SCHEDULED',
  RESOLVED: 'RESOLVED',
});

export const REQUEST_PRIORITIES = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
});

const maintenanceRequestSchema = new mongoose.Schema(
  {
    unitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Unit',
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: [3, 'Description must be at least 3 characters'],
    },
    priority: {
      type: String,
      enum: Object.values(REQUEST_PRIORITIES),
      default: REQUEST_PRIORITIES.MEDIUM,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUSES),
      default: REQUEST_STATUSES.REPORTED,
      index: true,
    },
    assignedContractorIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    resolvedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

maintenanceRequestSchema.index({ assignedContractorIds: 1 });
maintenanceRequestSchema.index({ createdAt: -1 });

export const MaintenanceRequest = mongoose.model('MaintenanceRequest', maintenanceRequestSchema);
