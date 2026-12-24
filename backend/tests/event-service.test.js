import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEventData, getEvent } from '../src/services/event-service.js';

test('buildEventData maps validated input without inventing omitted fields', () => {
  const data = buildEventData({
    name: 'Launch party',
    eventDate: '2026-12-24T12:00:00.000Z',
    location: null,
  });

  assert.equal(data.name, 'Launch party');
  assert.equal(data.eventDate.toISOString(), '2026-12-24T12:00:00.000Z');
  assert.equal(data.location, null);
  assert.equal(Object.hasOwn(data, 'status'), false);
});

test('organizers can only retrieve their own events', async () => {
  let query;
  const prisma = {
    event: {
      findFirst: async (args) => {
        query = args;
        return null;
      },
    },
  };

  await assert.rejects(
    getEvent(prisma, { id: 'organizer-1', role: 'ORGANIZER' }, 'event-1'),
    { status: 404 },
  );
  assert.deepEqual(query.where, { id: 'event-1', organizerId: 'organizer-1' });
});

test('super admins can retrieve events without an organizer filter', async () => {
  let query;
  const expected = { id: 'event-1' };
  const prisma = {
    event: {
      findFirst: async (args) => {
        query = args;
        return expected;
      },
    },
  };

  assert.equal(await getEvent(prisma, { id: 'admin-1', role: 'SUPER_ADMIN' }, 'event-1'), expected);
  assert.deepEqual(query.where, { id: 'event-1' });
});
