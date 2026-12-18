const { Incident } = require('../models/Incident');
const { Service } = require('../models/Service');
const { Activity } = require('../models/Activity');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { recordActivity } = require('./activityService');

const POPULATE_FIELDS = [
  { path: 'reporter', select: 'name email role title avatarColor' },
  { path: 'assignee', select: 'name email role title avatarColor' },
  { path: 'service', select: 'name slug status tier' },
];

async function validateReferences({ serviceId, assigneeId }) {
  if (serviceId) {
    const serviceExists = await Service.exists({ _id: serviceId });
    if (!serviceExists) {
      throw new ApiError(404, 'Referenced service not found.');
    }
  }
  if (assigneeId) {
    const assigneeExists = await User.exists({ _id: assigneeId });
    if (!assigneeExists) {
      throw new ApiError(404, 'Referenced assignee not found.');
    }
  }
}

async function createIncident(payload, actor) {
  const serviceId = payload.service || null;
  const assigneeId = payload.assignee || null;

  await validateReferences({ serviceId, assigneeId });

  const incident = await Incident.create({
    title: payload.title,
    description: payload.description,
    category: payload.category,
    priority: payload.priority,
    status: payload.status,
    service: serviceId,
    assignee: assigneeId,
    reporter: actor._id,
    resolutionNotes: payload.resolutionNotes || '',
  });

  await recordActivity({
    incidentId: incident._id,
    actorId: actor._id,
    action: 'created',
    summary: `${actor.name} created incident ${incident.incidentKey}`,
    metadata: { priority: incident.priority, status: incident.status },
  });

  if (assigneeId) {
    const assigneeUser = await User.findById(assigneeId).select('name').lean();
    await recordActivity({
      incidentId: incident._id,
      actorId: actor._id,
      action: 'assigned',
      summary: `${actor.name} assigned incident to ${assigneeUser?.name || 'team member'}`,
      metadata: { assigneeId },
    });
  }

  return Incident.findById(incident._id).populate(POPULATE_FIELDS);
}

async function listIncidents(query) {
  const {
    search = '',
    status,
    priority,
    category,
    assignee,
    service,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
  } = query;

  const filter = {};

  if (status && status !== 'all') {
    filter.status = status;
  }
  if (priority && priority !== 'all') {
    filter.priority = priority;
  }
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (assignee && assignee !== 'all') {
    filter.assignee = assignee === 'unassigned' ? null : assignee;
  }
  if (service && service !== 'all') {
    filter.service = service;
  }
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { incidentKey: regex }];
  }

  const allowedSortFields = {
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    priority: 'priorityWeight',
    status: 'status',
  };
  const sortField = allowedSortFields[sortBy] || 'createdAt';
  const direction = sortOrder === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate(POPULATE_FIELDS)
      .sort({ [sortField]: direction, _id: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Incident.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

async function getIncidentById(incidentId) {
  const incident = await Incident.findById(incidentId).populate(POPULATE_FIELDS).lean();
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }
  return incident;
}

async function updateIncident(incidentId, updates, actor) {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  const serviceId = updates.service === '' ? null : updates.service;
  const assigneeId = updates.assignee === '' ? null : updates.assignee;

  await validateReferences({
    serviceId: serviceId || undefined,
    assigneeId: assigneeId || undefined,
  });

  const previous = {
    status: incident.status,
    priority: incident.priority,
    category: incident.category,
    service: incident.service ? incident.service.toString() : null,
    assignee: incident.assignee ? incident.assignee.toString() : null,
    title: incident.title,
    description: incident.description,
    resolutionNotes: incident.resolutionNotes,
  };

  if (updates.title !== undefined) incident.title = updates.title;
  if (updates.description !== undefined) incident.description = updates.description;
  if (updates.category !== undefined) incident.category = updates.category;
  if (updates.priority !== undefined) incident.priority = updates.priority;
  if (updates.status !== undefined) incident.status = updates.status;
  if (updates.service !== undefined) incident.service = serviceId;
  if (updates.assignee !== undefined) incident.assignee = assigneeId;
  if (updates.resolutionNotes !== undefined) incident.resolutionNotes = updates.resolutionNotes;

  await incident.save();

  const activities = [];

  if (updates.status !== undefined && updates.status !== previous.status) {
    const isResolved = updates.status === 'resolved';
    const isReopened = previous.status === 'resolved' && updates.status !== 'resolved';
    activities.push({
      incidentId: incident._id,
      actorId: actor._id,
      action: isResolved ? 'resolved' : isReopened ? 'reopened' : 'status_changed',
      summary: `${actor.name} changed status from ${previous.status} to ${updates.status}`,
      metadata: { field: 'status', from: previous.status, to: updates.status },
    });
  }

  if (updates.priority !== undefined && updates.priority !== previous.priority) {
    activities.push({
      incidentId: incident._id,
      actorId: actor._id,
      action: 'priority_changed',
      summary: `${actor.name} changed priority from ${previous.priority} to ${updates.priority}`,
      metadata: { field: 'priority', from: previous.priority, to: updates.priority },
    });
  }

  if (updates.assignee !== undefined) {
    const nextAssignee = assigneeId ? assigneeId.toString() : null;
    if (nextAssignee !== previous.assignee) {
      if (nextAssignee) {
        const nextUser = await User.findById(nextAssignee).select('name').lean();
        activities.push({
          incidentId: incident._id,
          actorId: actor._id,
          action: 'assigned',
          summary: `${actor.name} assigned incident to ${nextUser?.name || 'team member'}`,
          metadata: { field: 'assignee', from: previous.assignee, to: nextAssignee },
        });
      } else {
        activities.push({
          incidentId: incident._id,
          actorId: actor._id,
          action: 'unassigned',
          summary: `${actor.name} unassigned the incident`,
          metadata: { field: 'assignee', from: previous.assignee, to: null },
        });
      }
    }
  }

  const nextService = serviceId ? serviceId.toString() : null;
  const contentChanged =
    (updates.title !== undefined && updates.title !== previous.title) ||
    (updates.description !== undefined && updates.description !== previous.description) ||
    (updates.category !== undefined && updates.category !== previous.category) ||
    (updates.service !== undefined && nextService !== previous.service) ||
    (updates.resolutionNotes !== undefined &&
      updates.resolutionNotes !== previous.resolutionNotes);

  if (contentChanged && activities.length === 0) {
    activities.push({
      incidentId: incident._id,
      actorId: actor._id,
      action: 'updated',
      summary: `${actor.name} updated incident details`,
      metadata: {},
    });
  }

  await Promise.all(activities.map((act) => recordActivity(act)));

  return Incident.findById(incident._id).populate(POPULATE_FIELDS);
}

async function deleteIncident(incidentId, actor) {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  const isReporter = incident.reporter.toString() === actor._id.toString();
  const isAdmin = actor.role === 'admin';
  if (!isReporter && !isAdmin) {
    throw new ApiError(403, 'Only the incident reporter or an administrator can delete this incident.');
  }

  await Promise.all([
    Incident.deleteOne({ _id: incident._id }),
    Activity.deleteMany({ incident: incident._id }),
  ]);

  return { id: incident._id, incidentKey: incident.incidentKey };
}

module.exports = {
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
};
