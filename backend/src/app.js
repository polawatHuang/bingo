import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import pino from 'pino';
import pinoHttp from 'pino-http';
import { createAuthRouter } from './routes/auth.js';
import { createEventsRouter } from './routes/events.js';
import { createGamesRouter } from './routes/games.js';
import { errorHandler, HttpError } from './lib/http.js';
import { getFrontendOrigins } from './config/frontend-origins.js';

const logger = pino({
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-player-token"]',
      'res.headers.set-cookie',
      'res.headers["set-cookie"]',
    ],
    censor: '[REDACTED]',
  },
});

function sanitizeLogUrl(url) {
  return url
    .replace(/(\/join\/)[^/?]+/gi, '$1[REDACTED]')
    .replace(/([?&](?:token|sessionId)=)[^&]*/gi, '$1[REDACTED]');
}

export function createApp({ prisma, config, realtime = null }) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(pinoHttp({
    logger,
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: sanitizeLogUrl(req.url) }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  }));
  app.use(cors({
    origin: getFrontendOrigins(config),
    credentials: true,
  }));
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use('/api/v1', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
      error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
    }),
  }));

  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.get('/health/ready', async (req, res, next) => {
    try {
      await prisma.user.count({ where: { id: '__readiness_check__' } });
      return res.json({ status: 'ready', database: 'connected' });
    } catch (error) {
      return next(error);
    }
  });
  app.use('/api/v1/auth', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
      error: { code: 'RATE_LIMITED', message: 'Too many authentication requests. Please try again later.' },
    }),
  }), createAuthRouter({ prisma, config }));
  app.use('/api/v1/events', createEventsRouter({ prisma, config }));
  app.use('/api/v1', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1500,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
      error: { code: 'RATE_LIMITED', message: 'Too many game requests. Please wait and try again.' },
    }),
  }), createGamesRouter({ prisma, config, realtime }));
  app.use((req, res, next) => next(new HttpError(404, 'Route not found.', 'NOT_FOUND')));
  app.use(errorHandler);

  return app;
}
