import mongoose from 'mongoose';

const unitSchema = new mongoose.Schema(
  {
    unitNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    monthlyRent: {
      type: Number,
      required: true,
      min: [1, 'Monthly rent must be greater than 0'],
    },
    tenantName: {
      type: String,
      required: true,
      trim: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

unitSchema.index({ unitNumber: 1 }, { unique: true });

export const Unit = mongoose.model('Unit', unitSchema);
