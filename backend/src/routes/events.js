import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../lib/http.js';
import { authenticate, requireRoles } from '../middleware/authenticate.js';
import { validateBody } from '../middleware/validate.js';
import {
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  updateEvent,
} from '../services/event-service.js';

const statuses = [
  'DRAFT',
  'PUBLISHED',
  'REGISTRATION_OPEN',
  'REGISTRATION_CLOSED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

const optionalText = (maximum) => z.string().trim().max(maximum).nullable().optional();
const urlSchema = z.union([
  z.url().max(2048).refine((value) => ['http:', 'https:'].includes(new URL(value).protocol)),
  z.literal(''),
]).nullable().optional();
const eventSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: optionalText(10000),
  logoUrl: urlSchema,
  coverUrl: urlSchema,
  eventDate: z.iso.datetime({ offset: true }).nullable().optional(),
  location: optionalText(255),
  status: z.enum(statuses).optional(),
}).strict();

const updateEventSchema = eventSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field must be provided.',
);

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export function createEventsRouter({ prisma, config }) {
  const router = Router();
  router.use(authenticate(prisma, config), requireRoles('SUPER_ADMIN', 'ORGANIZER'));

  router.get('/', asyncHandler(async (req, res) => {
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      throw new HttpError(400, 'Pagination parameters are invalid.', 'VALIDATION_ERROR');
    }

    const result = await listEvents(prisma, req.auth.user, parsed.data);
    return res.json({ data: result.items, pagination: {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      totalPages: Math.ceil(result.total / result.pageSize),
    } });
  }));

  router.post('/', validateBody(eventSchema), asyncHandler(async (req, res) => {
    const event = await createEvent(prisma, req.auth.user, req.validatedBody);
    return res.status(201).json({ data: event });
  }));

  router.get('/:eventId', asyncHandler(async (req, res) => {
    const event = await getEvent(prisma, req.auth.user, req.params.eventId);
    return res.json({ data: event });
  }));

  router.put('/:eventId', validateBody(updateEventSchema), asyncHandler(async (req, res) => {
    const event = await updateEvent(prisma, req.auth.user, req.params.eventId, req.validatedBody);
    return res.json({ data: event });
  }));

  router.delete('/:eventId', asyncHandler(async (req, res) => {
    await deleteEvent(prisma, req.auth.user, req.params.eventId);
    return res.status(204).end();
  }));

  return router;
}
