import mongoose from 'mongoose';

const alertDismissalSchema = new mongoose.Schema({
  unitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Unit',
    required: true,
  },
  month: {
    type: String,
    required: true,
    match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format'],
  },
  dismissedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  dismissedAt: {
    type: Date,
    default: Date.now,
  },
});

// Keying dismissal per (unitId, month) ensures an alert returns in later months if unpaid
alertDismissalSchema.index({ unitId: 1, month: 1 }, { unique: true });

export const AlertDismissal = mongoose.model('AlertDismissal', alertDismissalSchema);
