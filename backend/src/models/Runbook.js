const mongoose = require('mongoose');
const { SEVERITIES } = require('./Incident');

const runbookStepSchema = new mongoose.Schema(
  {
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: [true, 'Step title is required'],
      trim: true,
      maxlength: [160, 'Step title must not exceed 160 characters'],
    },
    command: {
      type: String,
      trim: true,
      default: '',
      maxlength: [600, 'Command must not exceed 600 characters'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Notes must not exceed 1000 characters'],
    },
  },
  { _id: true }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Runbook title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [160, 'Title must not exceed 160 characters'],
    },
    service: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [80, 'Service name must not exceed 80 characters'],
    },
    severity: {
      type: String,
      enum: SEVERITIES,
      default: 'P2',
    },
    triggerCondition: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Trigger condition must not exceed 500 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description must not exceed 2000 characters'],
    },
    steps: {
      type: [runbookStepSchema],
      default: [],
    },
    tags: {
      type: [String],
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

runbookSchema.index({ owner: 1, service: 1, createdAt: -1 });

module.exports = mongoose.model('Runbook', runbookSchema);

