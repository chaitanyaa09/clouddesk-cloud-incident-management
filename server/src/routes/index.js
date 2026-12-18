const express = require('express');
const authRoutes = require('./authRoutes');
const incidentRoutes = require('./incidentRoutes');
const serviceRoutes = require('./serviceRoutes');
const teamRoutes = require('./teamRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const userRoutes = require('./userRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'CloudDesk API is healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/incidents', incidentRoutes);
router.use('/services', serviceRoutes);
router.use('/team', teamRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/users', userRoutes);

module.exports = router;
