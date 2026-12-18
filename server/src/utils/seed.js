require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const { Service } = require('../models/Service');
const { Incident } = require('../models/Incident');
const { Activity } = require('../models/Activity');

async function seedDatabase() {
  await connectDB();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    console.log('Database already contains data. Skipping seed.');
    await disconnectDB();
    return;
  }

  const users = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'aarav@clouddesk.dev',
      password: 'Password123!',
      role: 'admin',
      title: 'Principal SRE',
      department: 'Cloud Infrastructure',
    },
    {
      name: 'Priya Sharma',
      email: 'priya@clouddesk.dev',
      password: 'Password123!',
      role: 'engineer',
      title: 'Senior DevOps Engineer',
      department: 'Platform Engineering',
    },
    {
      name: 'Liam Chen',
      email: 'liam@clouddesk.dev',
      password: 'Password123!',
      role: 'engineer',
      title: 'Backend Systems Engineer',
      department: 'Core API',
    },
  ]);

  const [aarav, priya, liam] = users;

  const services = await Service.create([
    {
      name: 'Core API Gateway',
      description: 'Primary edge routing, authentication, and rate-limiting gateway for all tenant traffic.',
      status: 'operational',
      tier: 'critical',
      owner: aarav._id,
      createdBy: aarav._id,
    },
    {
      name: 'PostgreSQL Primary Cluster',
      description: 'Managed relational database cluster handling transactional billing and user state.',
      status: 'degraded',
      tier: 'critical',
      owner: priya._id,
      createdBy: aarav._id,
    },
    {
      name: 'Object Storage Pipeline',
      description: 'Asynchronous artifact ingestion and CDN distribution pipeline.',
      status: 'operational',
      tier: 'standard',
      owner: liam._id,
      createdBy: aarav._id,
    },
    {
      name: 'Notification Worker Fleet',
      description: 'Queue-backed webhook, email, and Slack alerting workers.',
      status: 'partial_outage',
      tier: 'standard',
      owner: priya._id,
      createdBy: priya._id,
    },
  ]);

  const [gateway, postgres, storage, notifications] = services;

  const incidentSpecs = [
    {
      title: 'Elevated p99 read latency on PostgreSQL Primary Cluster',
      description:
        'Read replicas in ap-south-1 are showing 420ms p99 latency after the 09:30 UTC index migration. Connection pool saturation reached 88%.',
      category: 'database',
      priority: 'critical',
      status: 'investigating',
      service: postgres._id,
      assignee: priya._id,
      reporter: aarav._id,
    },
    {
      title: 'Webhook delivery delays in Notification Worker Fleet',
      description:
        'Dead-letter queue depth grew to 1,400 messages due to downstream timeout spikes from a third-party SMTP relay.',
      category: 'network',
      priority: 'high',
      status: 'open',
      service: notifications._id,
      assignee: liam._id,
      reporter: priya._id,
    },
    {
      title: 'TLS certificate renewal warning on internal ingress',
      description:
        'Automated cert-manager renewal succeeded on staging but requires manual verification on two legacy edge nodes.',
      category: 'security',
      priority: 'medium',
      status: 'open',
      service: gateway._id,
      assignee: aarav._id,
      reporter: liam._id,
    },
    {
      title: 'Object Storage CDN cache invalidation lag',
      description:
        'Static asset purge requests took ~4 minutes instead of the expected 15 seconds. Resolved after purging stale edge worker state.',
      category: 'deployment',
      priority: 'low',
      status: 'resolved',
      service: storage._id,
      assignee: liam._id,
      reporter: aarav._id,
      resolutionNotes: 'Restarted edge invalidation workers and verified 12s purge SLA.',
    },
  ];

  for (const spec of incidentSpecs) {
    const incident = await Incident.create(spec);
    await Activity.create({
      incident: incident._id,
      actor: spec.reporter,
      action: 'created',
      summary: `Created incident ${incident.incidentKey}`,
      metadata: { priority: incident.priority, status: incident.status },
    });
    if (spec.status === 'resolved') {
      await Activity.create({
        incident: incident._id,
        actor: spec.assignee,
        action: 'resolved',
        summary: `Marked ${incident.incidentKey} as resolved`,
        metadata: { status: 'resolved' },
      });
    }
  }

  console.log('CloudDesk demo data seeded successfully.');
  await disconnectDB();
}

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
