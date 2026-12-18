const { Service } = require('../models/Service');
const { Incident } = require('../models/Incident');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

async function listServices() {
  const [services, openCounts] = await Promise.all([
    Service.find()
      .populate('owner', 'name email role title avatarColor')
      .sort({ name: 1 })
      .lean(),
    Incident.aggregate([
      { $match: { service: { $ne: null }, status: { $ne: 'resolved' } } },
      { $group: { _id: '$service', activeIncidentCount: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(openCounts.map((c) => [c._id.toString(), c.activeIncidentCount]));

  return services.map((service) => ({
    ...service,
    activeIncidentCount: countMap.get(service._id.toString()) || 0,
  }));
}

async function createService(payload, actor) {
  const ownerId = payload.owner || actor._id;
  if (payload.owner) {
    const ownerExists = await User.exists({ _id: ownerId });
    if (!ownerExists) {
      throw new ApiError(404, 'Service owner not found.');
    }
  }

  const service = await Service.create({
    name: payload.name,
    description: payload.description,
    status: payload.status,
    tier: payload.tier,
    owner: ownerId,
    createdBy: actor._id,
    lastCheckedAt: new Date(),
  });

  return Service.findById(service._id).populate('owner', 'name email role title avatarColor').lean();
}

async function getServiceById(serviceId) {
  const service = await Service.findById(serviceId)
    .populate('owner', 'name email role title avatarColor')
    .lean();

  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  const incidents = await Incident.find({ service: serviceId })
    .populate('assignee', 'name email avatarColor')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return { ...service, incidents };
}

async function updateService(serviceId, updates, _actor) {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  if (updates.owner) {
    const ownerExists = await User.exists({ _id: updates.owner });
    if (!ownerExists) {
      throw new ApiError(404, 'Service owner not found.');
    }
    service.owner = updates.owner;
  }

  if (updates.name !== undefined) service.name = updates.name;
  if (updates.description !== undefined) service.description = updates.description;
  if (updates.status !== undefined) service.status = updates.status;
  if (updates.tier !== undefined) service.tier = updates.tier;
  service.lastCheckedAt = new Date();

  await service.save();

  return Service.findById(service._id).populate('owner', 'name email role title avatarColor').lean();
}

async function deleteService(serviceId, actor) {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  const isOwnerOrCreator =
    service.owner.toString() === actor._id.toString() ||
    service.createdBy.toString() === actor._id.toString();

  if (!isOwnerOrCreator && actor.role !== 'admin') {
    throw new ApiError(403, 'Only the service owner or an administrator can delete this service.');
  }

  await Promise.all([
    Service.deleteOne({ _id: service._id }),
    Incident.updateMany({ service: service._id }, { $set: { service: null } }),
  ]);

  return { id: service._id, name: service.name };
}

module.exports = {
  listServices,
  createService,
  getServiceById,
  updateService,
  deleteService,
};
