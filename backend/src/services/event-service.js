import { HttpError } from '../lib/http.js';

export function buildEventData(input) {
  const data = {};
  for (const key of [
    'name',
    'description',
    'logoUrl',
    'coverUrl',
    'eventDate',
    'location',
    'status',
  ]) {
    if (Object.hasOwn(input, key)) {
      data[key] = key === 'eventDate' && input[key] !== null
        ? new Date(input[key])
        : input[key];
    }
  }
  return data;
}

function eventScope(user) {
  return user.role === 'SUPER_ADMIN' ? {} : { organizerId: user.id };
}

export async function listEvents(prisma, user, { page, pageSize }) {
  const where = eventScope(user);
  const [items, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      orderBy: [{ eventDate: 'asc' }, { createdAt: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.event.count({ where }),
  ]);

  return { items, page, pageSize, total };
}

export async function getEvent(prisma, user, eventId) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, ...eventScope(user) },
  });
  if (!event) {
    throw new HttpError(404, 'Event not found.', 'NOT_FOUND');
  }
  return event;
}

export async function createEvent(prisma, user, input) {
  return prisma.event.create({
    data: { ...buildEventData(input), organizerId: user.id },
  });
}

export async function updateEvent(prisma, user, eventId, input) {
  await getEvent(prisma, user, eventId);
  return prisma.event.update({
    where: { id: eventId },
    data: buildEventData(input),
  });
}

export async function deleteEvent(prisma, user, eventId) {
  await getEvent(prisma, user, eventId);
  await prisma.event.delete({ where: { id: eventId } });
}
