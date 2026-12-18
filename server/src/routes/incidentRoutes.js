const express = require('express');
const incidentController = require('../controllers/incidentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createIncidentSchema, updateIncidentSchema } = require('../validators/incidentValidator');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(incidentController.listIncidents)
  .post(
    authorize('admin', 'engineer'),
    validate(createIncidentSchema),
    incidentController.createIncident
  );

router
  .route('/:id')
  .get(incidentController.getIncident)
  .patch(
    authorize('admin', 'engineer'),
    validate(updateIncidentSchema),
    incidentController.updateIncident
  )
  .delete(authorize('admin', 'engineer'), incidentController.deleteIncident);

router.get('/:id/activities', incidentController.getIncidentActivities);

module.exports = router;
