const { z } = require('zod');
const { SERVICE_STATUSES, SERVICE_TIERS } = require('../models/Service');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createServiceSchema = z.object({
  name: z
    .string({ required_error: 'Service name is required' })
    .trim()
    .min(2, 'Service name must be at least 2 characters')
    .max(100, 'Service name cannot exceed 100 characters'),
  description: z
    .string({ required_error: 'Service description is required' })
    .trim()
    .min(5, 'Description must be at least 5 characters')
    .max(500, 'Description cannot exceed 500 characters'),
  status: z.enum(SERVICE_STATUSES).default('operational'),
  tier: z.enum(SERVICE_TIERS).default('standard'),
  owner: z.string().regex(objectIdRegex, 'Invalid owner ID').optional(),
});

const updateServiceSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().min(5).max(500).optional(),
    status: z.enum(SERVICE_STATUSES).optional(),
    tier: z.enum(SERVICE_TIERS).optional(),
    owner: z.string().regex(objectIdRegex, 'Invalid owner ID').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

module.exports = { createServiceSchema, updateServiceSchema };
