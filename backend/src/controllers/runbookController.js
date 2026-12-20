const Runbook = require('../models/Runbook');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeSteps(steps = []) {
  return steps.map((step, index) => ({
    order: index + 1,
    title: step.title,
    command: step.command || '',
    notes: step.notes || '',
  }));
}

const listRunbooks = asyncHandler(async (req, res) => {
  const { search, service, severity } = req.query;

  const filter = { owner: req.user._id };
  if (severity) filter.severity = severity;
  if (service) filter.service = new RegExp(`^${escapeRegex(service)}$`, 'i');
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: regex },
      { service: regex },
      { description: regex },
      { triggerCondition: regex },
      { tags: regex },
    ];
  }

  const items = await Runbook.find(filter).sort({ updatedAt: -1 });

  res.json({
    success: true,
    data: { items },
  });
});

const getRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }

  res.json({
    success: true,
    data: { runbook },
  });
});

const createRunbook = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    steps: normalizeSteps(req.body.steps),
    owner: req.user._id,
  };

  const runbook = await Runbook.create(payload);

  res.status(201).json({
    success: true,
    data: { runbook },
  });
});

const updateRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }

  const updates = { ...req.body };
  if (updates.steps) {
    updates.steps = normalizeSteps(updates.steps);
  }

  Object.assign(runbook, updates);
  await runbook.save();

  res.json({
    success: true,
    data: { runbook },
  });
});

const deleteRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id,
  });
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }

  res.json({
    success: true,
    data: { deletedId: runbook._id },
  });
});

module.exports = {
  listRunbooks,
  getRunbook,
  createRunbook,
  updateRunbook,
  deleteRunbook,
};

