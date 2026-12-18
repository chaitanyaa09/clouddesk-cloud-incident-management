const { z } = require('zod');
const {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
} = require('../models/Incident');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const nullableObjectId = z
  .string()
  .regex(objectIdRegex, 'Invalid identifier format')
  .nullable()
  .optional()
  .or(z.literal(''));

const createIncidentSchema = z.object({
  title: z
    .string({ required_error: 'Incident title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(160, 'Title cannot exceed 160 characters'),
  description: z
    .string({ required_error: 'Description is required' })
    .trim()
    .min(5, 'Description must be at least 5 characters')
    .max(4000, 'Description cannot exceed 4000 characters'),
  category: z.enum(INCIDENT_CATEGORIES).default('application'),
  priority: z.enum(INCIDENT_PRIORITIES).default('medium'),
  status: z.enum(INCIDENT_STATUSES).default('open'),
  service: nullableObjectId,
  assignee: nullableObjectId,
  resolutionNotes: z.string().trim().max(2000).optional(),
});

const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(3).max(160).optional(),
    description: z.string().trim().min(5).max(4000).optional(),
    category: z.enum(INCIDENT_CATEGORIES).optional(),
    priority: z.enum(INCIDENT_PRIORITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    service: nullableObjectId,
    assignee: nullableObjectId,
    resolutionNotes: z.string().trim().max(2000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

module.exports = { createIncidentSchema, updateIncidentSchema };
