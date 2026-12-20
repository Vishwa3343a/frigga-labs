const { z } = require('zod');
const { SEVERITIES } = require('../models/Incident');

const stepSchema = z.object({
  order: z.number().int().min(1).optional(),
  title: z
    .string()
    .trim()
    .min(2, 'Step title must be at least 2 characters')
    .max(160, 'Step title must not exceed 160 characters'),
  command: z.string().trim().max(600).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

const tagsSchema = z
  .array(z.string().trim().min(1).max(32))
  .max(10, 'Maximum 10 tags allowed')
  .optional()
  .transform((tags) => (tags ? [...new Set(tags.map((t) => t.toLowerCase()))] : undefined));

const createRunbookSchema = z.object({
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
  severity: z.enum(SEVERITIES).default('P2'),
  triggerCondition: z.string().trim().max(500).optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
  steps: z.array(stepSchema).max(30, 'Maximum 30 steps allowed').optional().default([]),
  tags: tagsSchema,
});

const updateRunbookSchema = z
  .object({
    title: z.string().trim().min(3).max(160).optional(),
    service: z.string().trim().min(1).max(80).optional(),
    severity: z.enum(SEVERITIES).optional(),
    triggerCondition: z.string().trim().max(500).optional(),
    description: z.string().trim().max(2000).optional(),
    steps: z.array(stepSchema).max(30, 'Maximum 30 steps allowed').optional(),
    tags: tagsSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const listRunbooksQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  service: z.string().trim().max(80).optional(),
  severity: z.enum(SEVERITIES).optional(),
});

module.exports = {
  createRunbookSchema,
  updateRunbookSchema,
  listRunbooksQuerySchema,
};

