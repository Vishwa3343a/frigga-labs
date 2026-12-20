const { z } = require('zod');
const { SEVERITIES, STATUSES, ENVIRONMENTS } = require('../models/Incident');

const tagsSchema = z
  .array(z.string().trim().min(1).max(32))
  .max(10, 'Maximum 10 tags allowed')
  .optional()
  .transform((tags) => (tags ? [...new Set(tags.map((t) => t.toLowerCase()))] : undefined));

const createIncidentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(160, 'Title must not exceed 160 characters'),
  service: z
    .string()
    .trim()
    .min(1, 'Service name is required')
    .max(80, 'Service name must not exceed 80 characters'),
  environment: z.enum(ENVIRONMENTS).default('production'),
  severity: z.enum(SEVERITIES).default('P2'),
  status: z.enum(STATUSES).default('open'),
  summary: z.string().trim().max(2000).optional().default(''),
  rootCause: z.string().trim().max(2000).optional().default(''),
  resolution: z.string().trim().max(2000).optional().default(''),
  tags: tagsSchema,
});

const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(3).max(160).optional(),
    service: z.string().trim().min(1).max(80).optional(),
    environment: z.enum(ENVIRONMENTS).optional(),
    severity: z.enum(SEVERITIES).optional(),
    status: z.enum(STATUSES).optional(),
    summary: z.string().trim().max(2000).optional(),
    rootCause: z.string().trim().max(2000).optional(),
    resolution: z.string().trim().max(2000).optional(),
    tags: tagsSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const addNoteSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, 'Note must be at least 2 characters')
    .max(1000, 'Note must not exceed 1000 characters'),
  type: z.enum(['note', 'resolution']).optional().default('note'),
});

const listIncidentsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(STATUSES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  environment: z.enum(ENVIRONMENTS).optional(),
  service: z.string().trim().max(80).optional(),
  sort: z
    .enum(['newest', 'oldest', 'severity', 'updated'])
    .optional()
    .default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

const exportIncidentsQuerySchema = listIncidentsQuerySchema
  .pick({ search: true, status: true, severity: true, environment: true, service: true, sort: true })
  .extend({ sort: listIncidentsQuerySchema.shape.sort });

module.exports = {
  createIncidentSchema,
  updateIncidentSchema,
  addNoteSchema,
  listIncidentsQuerySchema,
  exportIncidentsQuerySchema,
};

