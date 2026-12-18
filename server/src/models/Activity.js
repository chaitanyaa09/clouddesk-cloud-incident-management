const mongoose = require('mongoose');

const ACTIVITY_ACTIONS = [
  'created',
  'status_changed',
  'priority_changed',
  'assigned',
  'unassigned',
  'updated',
  'resolved',
  'reopened',
];

const activitySchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: ACTIVITY_ACTIONS,
      required: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ incident: 1, createdAt: -1 });

module.exports = {
  Activity: mongoose.model('Activity', activitySchema),
  ACTIVITY_ACTIONS,
};
