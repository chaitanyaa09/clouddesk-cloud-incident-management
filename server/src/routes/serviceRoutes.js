const express = require('express');
const serviceController = require('../controllers/serviceController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createServiceSchema, updateServiceSchema } = require('../validators/serviceValidator');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(serviceController.listServices)
  .post(
    authorize('admin', 'engineer'),
    validate(createServiceSchema),
    serviceController.createService
  );

router
  .route('/:id')
  .get(serviceController.getService)
  .patch(
    authorize('admin', 'engineer'),
    validate(updateServiceSchema),
    serviceController.updateService
  )
  .delete(authorize('admin', 'engineer'), serviceController.deleteService);

module.exports = router;
