const User = require('../models/User');
const { Incident } = require('../models/Incident');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const listTeamMembers = asyncHandler(async (_req, res) => {
  const [members, assignedCounts] = await Promise.all([
    User.find()
      .select('name email role title department avatarColor lastActiveAt createdAt')
      .sort({ name: 1 })
      .lean(),
    Incident.aggregate([
      { $match: { assignee: { $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          totalAssigned: { $sum: 1 },
          activeAssigned: {
            $sum: { $cond: [{ $ne: ['$status', 'resolved'] }, 1, 0] },
          },
          resolvedAssigned: {
            $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const statsMap = new Map(assignedCounts.map((s) => [s._id.toString(), s]));

  const data = members.map((member) => {
    const stats = statsMap.get(member._id.toString());
    return {
      ...member,
      id: member._id,
      stats: {
        totalAssigned: stats?.totalAssigned || 0,
        activeAssigned: stats?.activeAssigned || 0,
        resolvedAssigned: stats?.resolvedAssigned || 0,
      },
    };
  });

  return sendSuccess(res, {
    message: 'Team members retrieved',
    data,
  });
});

const getTeamMemberById = asyncHandler(async (req, res) => {
  const member = await User.findById(req.params.id)
    .select('name email role title department avatarColor lastActiveAt createdAt')
    .lean();

  if (!member) {
    throw new ApiError(404, 'Team member not found.');
  }

  const assignedIncidents = await Incident.find({ assignee: member._id })
    .populate('service', 'name status')
    .populate('reporter', 'name avatarColor')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, {
    message: 'Team member details retrieved',
    data: {
      ...member,
      id: member._id,
      assignedIncidents,
    },
  });
});

module.exports = {
  listTeamMembers,
  getTeamMemberById,
};
