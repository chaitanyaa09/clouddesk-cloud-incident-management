const { Incident } = require('../models/Incident');
const { Service } = require('../models/Service');
const { Activity } = require('../models/Activity');

async function getDashboardOverview() {
  const [statusCounts, criticalCount, services, recentIncidents, recentActivities] =
    await Promise.all([
      Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Incident.countDocuments({ priority: 'critical', status: { $ne: 'resolved' } }),
      Service.find().select('name status tier lastCheckedAt').sort({ name: 1 }).lean(),
      Incident.find()
        .populate('assignee', 'name avatarColor')
        .populate('service', 'name status')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Activity.find()
        .populate('actor', 'name avatarColor')
        .populate('incident', 'incidentKey title')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

  const countsByStatus = { open: 0, investigating: 0, resolved: 0 };
  for (const row of statusCounts) {
    countsByStatus[row._id] = row.count;
  }

  const totalIncidents =
    countsByStatus.open + countsByStatus.investigating + countsByStatus.resolved;

  const serviceHealth = {
    total: services.length,
    operational: services.filter((s) => s.status === 'operational').length,
    degraded: services.filter((s) => s.status === 'degraded').length,
    partialOutage: services.filter((s) => s.status === 'partial_outage').length,
    majorOutage: services.filter((s) => s.status === 'major_outage').length,
    services,
  };

  return {
    metrics: {
      totalIncidents,
      openIncidents: countsByStatus.open,
      investigatingIncidents: countsByStatus.investigating,
      resolvedIncidents: countsByStatus.resolved,
      criticalIncidents: criticalCount,
    },
    serviceHealth,
    recentIncidents,
    recentActivities,
  };
}

async function getDashboardAnalytics() {
  const now = new Date();
  const sevenDaysAgo = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6, 0, 0, 0, 0)
  );

  const [priorityAgg, statusAgg, categoryAgg, trendAgg] = await Promise.all([
    Incident.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          },
          created: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
          },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]),
  ]);

  const priorityOrder = ['critical', 'high', 'medium', 'low'];
  const priorityMap = new Map(priorityAgg.map((p) => [p._id, p.count]));
  const priorityDistribution = priorityOrder.map((priority) => ({
    name: priority.charAt(0).toUpperCase() + priority.slice(1),
    key: priority,
    count: priorityMap.get(priority) || 0,
  }));

  const statusOrder = ['open', 'investigating', 'resolved'];
  const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
  const statusDistribution = statusOrder.map((status) => ({
    name: status.charAt(0).toUpperCase() + status.slice(1),
    key: status,
    count: statusMap.get(status) || 0,
  }));

  const categoryDistribution = categoryAgg.map((c) => ({
    name: c._id.charAt(0).toUpperCase() + c._id.slice(1),
    key: c._id,
    count: c.count,
  }));

  const trendMap = new Map(trendAgg.map((t) => [t._id.date, t]));
  const dailyTrend = [];
  for (let i = 0; i < 7; i += 1) {
    const day = new Date(sevenDaysAgo);
    day.setUTCDate(sevenDaysAgo.getUTCDate() + i);
    const iso = day.toISOString().slice(0, 10);
    const label = day.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const entry = trendMap.get(iso);
    dailyTrend.push({
      date: iso,
      label,
      created: entry ? entry.created : 0,
      resolved: entry ? entry.resolved : 0,
    });
  }

  return {
    priorityDistribution,
    statusDistribution,
    categoryDistribution,
    dailyTrend,
  };
}

module.exports = {
  getDashboardOverview,
  getDashboardAnalytics,
};
