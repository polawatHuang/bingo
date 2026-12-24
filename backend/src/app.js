import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { createAuthRouter } from './routes/auth.js';
import { createEventsRouter } from './routes/events.js';
import { errorHandler, HttpError } from './lib/http.js';

export function createApp({ prisma, config }) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    origin: config.FRONTEND_URL,
    credentials: true,
  }));
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use('/api/v1', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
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
  app.use((req, res, next) => next(new HttpError(404, 'Route not found.', 'NOT_FOUND')));
  app.use(errorHandler);

  return app;
}
