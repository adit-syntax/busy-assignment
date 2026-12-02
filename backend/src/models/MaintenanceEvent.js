import mongoose from 'mongoose';

export const EVENT_TYPES = Object.freeze({
  CREATED: 'CREATED',
  DETAILS_UPDATED: 'DETAILS_UPDATED',
  STATUS_CHANGED: 'STATUS_CHANGED',
  CONTRACTOR_ASSIGNED: 'CONTRACTOR_ASSIGNED',
  CONTRACTOR_UNASSIGNED: 'CONTRACTOR_UNASSIGNED',
  NOTE_ADDED: 'NOTE_ADDED',
});

const maintenanceEventSchema = new mongoose.Schema(
  {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MaintenanceRequest',
      required: true,
      index: true,
      immutable: true,
    },
    eventType: {
      type: String,
      enum: Object.values(EVENT_TYPES),
      required: true,
      immutable: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    actorName: {
      type: String,
      required: true,
      immutable: true,
    },
    actorRole: {
      type: String,
      required: true,
      immutable: true,
    },
    fromValue: {
      type: String,
      default: null,
      immutable: true,
    },
    toValue: {
      type: String,
      default: null,
      immutable: true,
    },
    targetContractorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      immutable: true,
    },
    targetContractorName: {
      type: String,
      default: null,
      immutable: true,
    },
    note: {
      type: String,
      default: null,
      immutable: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { versionKey: false }
);

maintenanceEventSchema.index({ requestId: 1, createdAt: 1 });

// Enforce append-only timeline at the ORM layer as well as the API layer
function rejectMutation() {
  throw new Error('Maintenance timeline events are immutable and cannot be modified or deleted.');
}

maintenanceEventSchema.pre('updateOne', rejectMutation);
maintenanceEventSchema.pre('updateMany', rejectMutation);
maintenanceEventSchema.pre('findOneAndUpdate', rejectMutation);
maintenanceEventSchema.pre('deleteOne', rejectMutation);
maintenanceEventSchema.pre('deleteMany', rejectMutation);
maintenanceEventSchema.pre('findOneAndDelete', rejectMutation);

export const MaintenanceEvent = mongoose.model('MaintenanceEvent', maintenanceEventSchema);
