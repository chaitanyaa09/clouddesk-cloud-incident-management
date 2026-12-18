const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const serviceHealthService = require('../services/serviceHealthService');

const listServices = asyncHandler(async (_req, res) => {
  const services = await serviceHealthService.listServices();
  return sendSuccess(res, {
    message: 'Services retrieved',
    data: services,
  });
});

const createService = asyncHandler(async (req, res) => {
  const service = await serviceHealthService.createService(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Service created successfully',
    data: service,
  });
});

const getService = asyncHandler(async (req, res) => {
  const service = await serviceHealthService.getServiceById(req.params.id);
  return sendSuccess(res, {
    message: 'Service retrieved',
    data: service,
  });
});

const updateService = asyncHandler(async (req, res) => {
  const service = await serviceHealthService.updateService(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    message: 'Service updated successfully',
    data: service,
  });
});

const deleteService = asyncHandler(async (req, res) => {
  const result = await serviceHealthService.deleteService(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Service deleted successfully',
    data: result,
  });
});

module.exports = {
  listServices,
  createService,
  getService,
  updateService,
  deleteService,
};
