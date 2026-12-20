const { Incident, SEVERITIES, STATUSES } = require('../models/Incident');
const Runbook = require('../models/Runbook');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SEVERITY_RANK = { P1: 1, P2: 2, P3: 3, P4: 4 };

function buildIncidentFilter(query, ownerId) {
  const { search, status, severity, environment, service } = query;
  const filter = { owner: ownerId };
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (environment) filter.environment = environment;
  if (service) filter.service = new RegExp(`^${escapeRegex(service)}$`, 'i');
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: regex },
      { service: regex },
      { summary: regex },
      { tags: regex },
    ];
  }
  return filter;
}

function sortIncidents(incidents, sort) {
  if (sort === 'severity') {
    return incidents.sort((a, b) => {
      const diff =
        (SEVERITY_RANK[a.severity] || 99) - (SEVERITY_RANK[b.severity] || 99);
      if (diff !== 0) return diff;
      return b.createdAt - a.createdAt;
    });
  }
  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    updated: { updatedAt: -1 },
  };
  return incidents.sort((a, b) => {
    const sortObj = sortMap[sort] || sortMap.newest;
    const field = Object.keys(sortObj)[0];
    return (b[field] - a[field]) * -sortObj[field];
  });
}

const listIncidents = asyncHandler(async (req, res) => {
  const { sort, page, limit } = req.query;
  const filter = buildIncidentFilter(req.query, req.user._id);
  const skip = (page - 1) * limit;

  let items;
  let total;

  if (sort === 'severity') {
    const allMatching = await Incident.find(filter).sort({ createdAt: -1 });
    sortIncidents(allMatching, sort);
    total = allMatching.length;
    items = allMatching.slice(skip, skip + limit);
  } else {
    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      updated: { updatedAt: -1 },
    };
    const sortObj = sortMap[sort] || sortMap.newest;
    [items, total] = await Promise.all([
      Incident.find(filter).sort(sortObj).skip(skip).limit(limit),
      Incident.countDocuments(filter),
    ]);
  }

  res.json({
    success: true,
    data: {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

const exportIncidents = asyncHandler(async (req, res) => {
  const filter = buildIncidentFilter(req.query, req.user._id);
  const incidents = await Incident.find(filter);
  sortIncidents(incidents, req.query.sort);

  const columns = [
    'title',
    'service',
    'environment',
    'severity',
    'status',
    'summary',
    'rootCause',
    'resolution',
    'tags',
    'resolvedAt',
    'createdAt',
    'updatedAt',
  ];
  const escapeCsv = (value) => {
    const text = Array.isArray(value) ? value.join(', ') : value == null ? '' : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = [
    columns,
    ...incidents.map((incident) =>
      columns.map((column) => incident[column])
    ),
  ];

  res
    .status(200)
    .type('text/csv')
    .attachment('incidents.csv')
    .send(rows.map((row) => row.map(escapeCsv).join(',')).join('\r\n'));
});

const getSummary = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;

  const [statusAgg, severityAgg, serviceAgg, mttrAgg, recentIncidents, runbookCount] =
    await Promise.all([
      Incident.aggregate([
        { $match: { owner: ownerId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: { owner: ownerId } },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: { owner: ownerId, status: { $ne: 'resolved' } } },
        {
          $group: {
            _id: '$service',
            activeCount: { $sum: 1 },
            highestSeverity: { $min: '$severity' },
          },
        },
        { $sort: { activeCount: -1, highestSeverity: 1 } },
        { $limit: 6 },
      ]),
      Incident.aggregate([
        {
          $match: {
            owner: ownerId,
            status: 'resolved',
            resolvedAt: { $ne: null },
          },
        },
        {
          $project: {
            durationMinutes: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 60000],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgMinutes: { $avg: '$durationMinutes' },
            resolvedCount: { $sum: 1 },
          },
        },
      ]),
      Incident.find({ owner: ownerId }).sort({ updatedAt: -1 }).limit(5),
      Runbook.countDocuments({ owner: ownerId }),
    ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of statusAgg) byStatus[row._id] = row.count;

  const bySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  for (const row of severityAgg) bySeverity[row._id] = row.count;

  const totalIncidents = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const activeIncidents = totalIncidents - (byStatus.resolved || 0);
  const mttrMinutes =
    mttrAgg.length > 0 ? Math.max(1, Math.round(mttrAgg[0].avgMinutes)) : null;

  res.json({
    success: true,
    data: {
      totalIncidents,
      activeIncidents,
      resolvedIncidents: byStatus.resolved || 0,
      runbookCount,
      mttrMinutes,
      byStatus,
      bySeverity,
      impactedServices: serviceAgg.map((row) => ({
        service: row._id,
        activeCount: row.activeCount,
        highestSeverity: row.highestSeverity,
      })),
      recentIncidents,
    },
  });
});

const getIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  const relatedRunbooks = await Runbook.find({
    owner: req.user._id,
    service: new RegExp(`^${escapeRegex(incident.service)}$`, 'i'),
  }).sort({ severity: 1, updatedAt: -1 });

  res.json({
    success: true,
    data: {
      incident,
      relatedRunbooks,
    },
  });
});

const createIncident = asyncHandler(async (req, res) => {
  const payload = req.body;
  const now = new Date();

  const incident = await Incident.create({
    ...payload,
    owner: req.user._id,
    resolvedAt: payload.status === 'resolved' ? now : null,
    timeline: [
      {
        type: 'created',
        message: `Incident opened with severity ${payload.severity} on ${payload.service} (${payload.environment}).`,
        authorName: req.user.name,
      },
    ],
  });

  res.status(201).json({
    success: true,
    data: { incident },
  });
});

const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  const previousStatus = incident.status;
  const updates = req.body;

  Object.assign(incident, updates);

  if (updates.status && updates.status !== previousStatus) {
    incident.timeline.push({
      type: updates.status === 'resolved' ? 'resolution' : 'status_change',
      message: `Status changed from ${previousStatus} to ${updates.status}.`,
      authorName: req.user.name,
    });

    if (updates.status === 'resolved') {
      incident.resolvedAt = new Date();
    } else if (previousStatus === 'resolved') {
      incident.resolvedAt = null;
    }
  }

  await incident.save();

  res.json({
    success: true,
    data: { incident },
  });
});

const addNote = asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  incident.timeline.push({
    type: req.body.type,
    message: req.body.message,
    authorName: req.user.name,
  });

  await incident.save();

  res.status(201).json({
    success: true,
    data: { incident },
  });
});

const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id,
  });
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  res.json({
    success: true,
    data: { deletedId: incident._id },
  });
});

module.exports = {
  listIncidents,
  exportIncidents,
  getSummary,
  getIncident,
  createIncident,
  updateIncident,
  addNote,
  deleteIncident,
};

