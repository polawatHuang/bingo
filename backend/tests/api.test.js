import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { hashRefreshToken } from '../src/lib/tokens.js';
import { createApp } from '../src/app.js';

const config = {
  FRONTEND_URL: 'http://localhost:3000',
  JWT_ACCESS_SECRET: 'test-secret-value-at-least-thirty-two-characters',
  JWT_ACCESS_EXPIRES_IN: '15m',
  REFRESH_TOKEN_DAYS: 30,
  cookieSecure: false,
};

function createTestApp({
  role = 'ORGANIZER',
  userId = 'organizer-1',
  prismaOverrides = {},
  configOverrides = {},
} = {}) {
  const user = {
    id: userId,
    name: 'Test Organizer',
    email: 'organizer@example.com',
    role,
    status: 'ACTIVE',
  };
  const prisma = {
    systemSetting: { ...prismaOverrides.systemSetting },
    user: {
      count: async () => 0,
      ...prismaOverrides.user,
    },
    session: {
      findFirst: async () => ({ id: 'session-1', user, userId, revokedAt: null }),
      ...prismaOverrides.session,
    },
    event: { ...prismaOverrides.event },
    $transaction: prismaOverrides.$transaction,
  };
  const token = jwt.sign(
    { role, sid: 'session-1' },
    config.JWT_ACCESS_SECRET,
    { subject: userId, expiresIn: '15m' },
  );

  return { app: createApp({ prisma, config: { ...config, ...configOverrides } }), token, prisma };
}

test('health endpoint is available without a database session', async () => {
  const { app } = createTestApp();
  const response = await request(app).get('/health');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('the Vercel frontend origin is allowed for CORS and guarded endpoints', async () => {
  const { app } = createTestApp();
  const origin = 'https://bingodee.vercel.app';
  const corsResponse = await request(app).get('/health').set('Origin', origin);
  const guardedResponse = await request(app)
    .post('/api/v1/auth/refresh')
    .set('Origin', origin)
    .send({ sessionId: 'session-1' });

  assert.equal(corsResponse.headers['access-control-allow-origin'], origin);
  assert.equal(guardedResponse.status, 401);
  assert.notEqual(guardedResponse.body.error.code, 'FORBIDDEN_ORIGIN');
});

test('readiness endpoint confirms database access', async () => {
  const { app } = createTestApp();
  const response = await request(app).get('/health/ready');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ready', database: 'connected' });
});

test('login issues a short-lived access token and stores only a refresh-token hash', async () => {
  const passwordHash = await bcrypt.hash('a-long-test-password', 4);
  let createdSession;
  const user = {
    id: 'admin-1',
    name: 'Platform Admin',
    email: 'admin@example.com',
    passwordHash,
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
  };
  const { app } = createTestApp({
    role: 'SUPER_ADMIN',
    userId: user.id,
    prismaOverrides: {
      user: {
        findUnique: async ({ where }) => {
          assert.equal(where.email, 'admin@example.com');
          return user;
        },
      },
      session: {
        create: async ({ data }) => { createdSession = data; return data; },
      },
    },
  });
  const response = await request(app)
    .post('/api/v1/auth/login')
    .set('Origin', config.FRONTEND_URL)
    .send({ email: 'ADMIN@example.com', password: 'a-long-test-password' });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.sessionId, createdSession.id);
  assert.equal(jwt.verify(response.body.data.accessToken, config.JWT_ACCESS_SECRET).sub, user.id);
  const cookie = response.headers['set-cookie'][0];
  const refreshToken = decodeURIComponent(cookie.match(/bingo_refresh=([^;]+)/)[1]);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);
  assert.equal(createdSession.refreshTokenHash, hashRefreshToken(refreshToken));
});

test('production login uses a secure cross-site cookie for the separate Vercel frontend', async () => {
  const passwordHash = await bcrypt.hash('a-long-test-password', 4);
  const user = {
    id: 'admin-1',
    name: 'Platform Admin',
    email: 'admin@example.com',
    passwordHash,
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
  };
  const { app } = createTestApp({
    role: 'SUPER_ADMIN',
    userId: user.id,
    configOverrides: { NODE_ENV: 'production', cookieSecure: true },
    prismaOverrides: {
      user: { findUnique: async () => user },
      session: { create: async ({ data }) => data },
    },
  });
  const response = await request(app)
    .post('/api/v1/auth/login')
    .set('Origin', 'https://bingodee.vercel.app')
    .send({ email: user.email, password: 'a-long-test-password' });
  const cookie = response.headers['set-cookie'][0];

  assert.equal(response.status, 200);
  assert.match(cookie, /SameSite=None/i);
  assert.match(cookie, /Secure/i);
});

test('event access is scoped to the authenticated organizer', async () => {
  let query;
  const event = { id: 'event-1', name: 'Party', organizerId: 'organizer-1' };
  const { app, token } = createTestApp({
    prismaOverrides: { event: { findFirst: async (args) => { query = args; return event; } } },
  });
  const response = await request(app)
    .get('/api/v1/events/event-1')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.id, event.id);
  assert.deepEqual(query.where, { id: 'event-1', organizerId: 'organizer-1' });
});

test('event creation always assigns the authenticated organizer', async () => {
  let query;
  const { app, token } = createTestApp({
    prismaOverrides: {
      event: {
        create: async (args) => {
          query = args;
          return { id: 'event-1', ...args.data };
        },
      },
    },
  });
  const response = await request(app)
    .post('/api/v1/events')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Launch party', status: 'DRAFT' });

  assert.equal(response.status, 201);
  assert.equal(query.data.organizerId, 'organizer-1');
  assert.equal(query.data.name, 'Launch party');
});

test('SQL-looking event values stay ordinary values and are passed through Prisma data', async () => {
  let query;
  const name = "' OR 1=1 --";
  const { app, token } = createTestApp({
    prismaOverrides: {
      event: {
        create: async (args) => {
          query = args;
          return { id: 'event-1', ...args.data };
        },
      },
    },
  });
  const response = await request(app)
    .post('/api/v1/events')
    .set('Authorization', `Bearer ${token}`)
    .send({ name });

  assert.equal(response.status, 201);
  assert.equal(query.data.name, name);
  assert.equal(Object.hasOwn(query, 'query'), false);
});

test('event creation rejects unrecognized and invalid fields', async () => {
  const { app, token } = createTestApp();
  const response = await request(app)
    .post('/api/v1/events')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: '', organizerId: 'attacker-controlled' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});

test('event image URLs reject executable schemes', async () => {
  const { app, token } = createTestApp();
  const response = await request(app)
    .post('/api/v1/events')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Launch party', logoUrl: 'javascript:alert(1)' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});

test('cookie-authenticated endpoints reject missing or foreign browser origins', async () => {
  const { app } = createTestApp();
  const missingOrigin = await request(app)
    .post('/api/v1/auth/refresh')
    .send({ sessionId: 'session-1' });
  const foreignOrigin = await request(app)
    .post('/api/v1/auth/refresh')
    .set('Origin', 'https://attacker.example')
    .send({ sessionId: 'session-1' });

  assert.equal(missingOrigin.status, 403);
  assert.equal(foreignOrigin.status, 403);
  assert.equal(foreignOrigin.body.error.code, 'FORBIDDEN_ORIGIN');
});

test('event endpoints reject requests without an access token', async () => {
  const { app } = createTestApp();
  const response = await request(app).get('/api/v1/events');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'UNAUTHENTICATED');
});

test('game creation keeps SQL-looking names as Prisma data values', async () => {
  let createArgs;
  const name = "' OR 1=1 --";
  const { app, token } = createTestApp({
    prismaOverrides: {
      event: { findFirst: async () => ({ id: 'event-1', status: 'DRAFT' }) },
      systemSetting: { findMany: async () => [] },
      $transaction: async (operation) => operation({
        game: {
          create: async (args) => {
            createArgs = args;
            return { id: 'game-1', ...args.data };
          },
        },
        activityLog: { create: async () => {} },
      }),
    },
  });

  const response = await request(app)
    .post('/api/v1/events/event-1/games')
    .set('Authorization', `Bearer ${token}`)
    .send({ name });

  assert.equal(response.status, 201);
  assert.equal(createArgs.data.name, name);
  assert.equal(Object.hasOwn(createArgs, 'query'), false);
});

test('game endpoints reject missing authentication and unrecognized fields', async () => {
  const { app, token } = createTestApp();
  const unauthorized = await request(app).get('/api/v1/games/game-1');
  const invalid = await request(app)
    .post('/api/v1/events/event-1/games')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Valid name', organizerId: 'attacker-controlled' });

  assert.equal(unauthorized.status, 401);
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');
});
