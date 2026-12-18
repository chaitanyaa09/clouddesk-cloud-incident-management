const mongoose = require('mongoose');
const { getNextSequence } = require('./Counter');

const INCIDENT_CATEGORIES = [
  'infrastructure',
  'network',
  'database',
  'security',
  'application',
  'deployment',
  'other',
];

const INCIDENT_PRIORITIES = ['critical', 'high', 'medium', 'low'];
const INCIDENT_STATUSES = ['open', 'investigating', 'resolved'];

const PRIORITY_WEIGHTS = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const incidentSchema = new mongoose.Schema(
  {
    incidentKey: {
      type: String,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    category: {
      type: String,
      enum: INCIDENT_CATEGORIES,
      default: 'application',
      index: true,
    },
    priority: {
      type: String,
      enum: INCIDENT_PRIORITIES,
      default: 'medium',
      index: true,
    },
    priorityWeight: {
      type: Number,
      default: 2,
      index: true,
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'open',
      index: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
      index: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Resolution notes cannot exceed 2000 characters'],
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ title: 'text', incidentKey: 'text', description: 'text' });

incidentSchema.pre('save', async function onSave(next) {
  if (!this.incidentKey) {
    const seq = await getNextSequence('incidentKey');
    this.incidentKey = `INC-${1000 + seq}`;
  }

  this.priorityWeight = PRIORITY_WEIGHTS[this.priority] || 2;

  if (this.status === 'resolved' && !this.resolvedAt) {
    this.resolvedAt = new Date();
  } else if (this.status !== 'resolved') {
    this.resolvedAt = null;
  }

  next();
});

module.exports = {
  Incident: mongoose.model('Incident', incidentSchema),
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  PRIORITY_WEIGHTS,
};
