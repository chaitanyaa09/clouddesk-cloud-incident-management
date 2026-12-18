const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const dashboardService = require('../services/dashboardService');

const getOverview = asyncHandler(async (_req, res) => {
  const overview = await dashboardService.getDashboardOverview();
  return sendSuccess(res, {
    message: 'Dashboard overview retrieved',
    data: overview,
  });
});

const getAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await dashboardService.getDashboardAnalytics();
  return sendSuccess(res, {
    message: 'Dashboard analytics retrieved',
    data: analytics,
  });
});

module.exports = {
  getOverview,
  getAnalytics,
};
