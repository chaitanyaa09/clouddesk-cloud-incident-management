const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const incidentService = require('../services/incidentService');
const activityService = require('../services/activityService');

const listIncidents = asyncHandler(async (req, res) => {
  const { items, meta } = await incidentService.listIncidents(req.query);
  return sendSuccess(res, {
    message: 'Incidents retrieved',
    data: items,
    meta,
  });
});

const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Incident created successfully',
    data: incident,
  });
});

const getIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.getIncidentById(req.params.id);
  return sendSuccess(res, {
    message: 'Incident retrieved',
    data: incident,
  });
});

const updateIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    message: 'Incident updated successfully',
    data: incident,
  });
});

const deleteIncident = asyncHandler(async (req, res) => {
  const result = await incidentService.deleteIncident(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Incident deleted successfully',
    data: result,
  });
});

const getIncidentActivities = asyncHandler(async (req, res) => {
  await incidentService.getIncidentById(req.params.id);
  const activities = await activityService.getIncidentActivities(req.params.id);
  return sendSuccess(res, {
    message: 'Incident activities retrieved',
    data: activities,
  });
});

module.exports = {
  listIncidents,
  createIncident,
  getIncident,
  updateIncident,
  deleteIncident,
  getIncidentActivities,
};
