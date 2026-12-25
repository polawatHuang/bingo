import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../lib/http.js';
import {
  createAccessToken,
  createRefreshToken,
  createSessionId,
  hashRefreshToken,
  refreshTokenMatches,
} from '../lib/tokens.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireFrontendOrigin } from '../middleware/origin.js';
import { validateBody } from '../middleware/validate.js';

const loginSchema = z.object({
  email: z.email().max(254).transform((value) => value.trim().toLowerCase()),
  password: z.string().min(1).max(200),
}).strict();

const refreshCookieName = 'bingo_refresh';

function cookieOptions(config) {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.NODE_ENV === 'production' ? 'none' : 'strict',
    path: '/api/v1/auth',
    maxAge: config.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  };
}

function clearRefreshCookie(res, config) {
  res.clearCookie(refreshCookieName, { ...cookieOptions(config), maxAge: undefined });
}

export function createAuthRouter({ prisma, config }) {
  const router = Router();
  const auth = authenticate(prisma, config);
  const checkOrigin = requireFrontendOrigin(config);

  router.post('/login', checkOrigin, validateBody(loginSchema), asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { email: req.validatedBody.email } });
    const validPassword = user
      ? await bcrypt.compare(req.validatedBody.password, user.passwordHash)
      : false;

    if (!user || user.status !== 'ACTIVE' || !validPassword) {
      throw new HttpError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
    }

    const sessionId = createSessionId();
    const refreshToken = createRefreshToken();
    const expiresAt = new Date(Date.now() + config.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);

    await prisma.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt,
      },
    });
    res.cookie(refreshCookieName, refreshToken, cookieOptions(config));
    return res.json({
      data: {
        accessToken: createAccessToken(user, sessionId, config),
        sessionId,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      },
    });
  }));

  router.post('/refresh', checkOrigin, asyncHandler(async (req, res) => {
    const refreshToken = req.cookies[refreshCookieName];
    if (!refreshToken) {
      clearRefreshCookie(res, config);
      throw new HttpError(401, 'A refresh session is required.', 'UNAUTHENTICATED');
    }

    const sessionId = req.body?.sessionId;
    if (typeof sessionId !== 'string') {
      clearRefreshCookie(res, config);
      throw new HttpError(401, 'The refresh session is invalid.', 'UNAUTHENTICATED');
    }

    const session = await prisma.session.findFirst({
      where: {
        id: sessionId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
    if (
      !session
      || session.user.status !== 'ACTIVE'
      || !refreshTokenMatches(refreshToken, session.refreshTokenHash)
    ) {
      clearRefreshCookie(res, config);
      throw new HttpError(401, 'The refresh session is invalid or expired.', 'UNAUTHENTICATED');
    }

    const nextRefreshToken = createRefreshToken();
    const nextExpiresAt = new Date(Date.now() + config.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);
    const rotation = await prisma.session.updateMany({
      where: {
        id: session.id,
        refreshTokenHash: session.refreshTokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        refreshTokenHash: hashRefreshToken(nextRefreshToken),
        expiresAt: nextExpiresAt,
      },
    });

    if (rotation.count !== 1) {
      clearRefreshCookie(res, config);
      throw new HttpError(401, 'The refresh session has already been rotated.', 'UNAUTHENTICATED');
    }

    res.cookie(refreshCookieName, nextRefreshToken, cookieOptions(config));
    return res.json({
      data: {
        accessToken: createAccessToken(session.user, session.id, config),
        sessionId: session.id,
        user: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          role: session.user.role,
        },
      },
    });
  }));

  router.post('/logout', auth, checkOrigin, asyncHandler(async (req, res) => {
    await prisma.session.updateMany({
      where: { id: req.auth.sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    clearRefreshCookie(res, config);
    return res.status(204).end();
  }));

  router.get('/me', auth, (req, res) => res.json({
    data: {
      id: req.auth.user.id,
      name: req.auth.user.name,
      email: req.auth.user.email,
      role: req.auth.user.role,
    },
  }));

  return router;
}
