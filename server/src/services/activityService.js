const { Activity } = require('../models/Activity');

async function recordActivity({ incidentId, actorId, action, summary, metadata = {} }) {
  return Activity.create({
    incident: incidentId,
    actor: actorId,
    action,
    summary,
    metadata,
  });
}

async function getIncidentActivities(incidentId) {
  return Activity.find({ incident: incidentId })
    .populate('actor', 'name email role title avatarColor')
    .sort({ createdAt: -1 })
    .lean();
}

module.exports = {
  recordActivity,
  getIncidentActivities,
};
