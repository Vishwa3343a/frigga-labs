const mongoose = require('mongoose');

const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['created', 'status_change', 'note', 'resolution'],
      default: 'note',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'Timeline entry must not exceed 1000 characters'],
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
const STATUSES = ['open', 'investigating', 'mitigated', 'resolved'];
const ENVIRONMENTS = ['production', 'staging', 'development'];

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [160, 'Title must not exceed 160 characters'],
    },
    service: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      maxlength: [80, 'Service name must not exceed 80 characters'],
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      default: 'production',
    },
    severity: {
      type: String,
      enum: SEVERITIES,
      default: 'P2',
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'open',
    },
    summary: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Summary must not exceed 2000 characters'],
    },
    rootCause: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Root cause must not exceed 2000 characters'],
    },
    resolution: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Resolution must not exceed 2000 characters'],
    },
    tags: {
      type: [String],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

incidentSchema.index({ owner: 1, status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ owner: 1, service: 1 });

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = {
  Incident,
  SEVERITIES,
  STATUSES,
  ENVIRONMENTS,
};

