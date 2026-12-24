import jwt from 'jsonwebtoken';
import { HttpError } from '../lib/http.js';

export function authenticate(prisma, config) {
  return async function authenticateRequest(req, res, next) {
    const authorization = req.get('authorization');
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : null;

    if (!token) {
      return next(new HttpError(401, 'Authentication is required.', 'UNAUTHENTICATED'));
    }

    let claims;
    try {
      claims = jwt.verify(token, config.JWT_ACCESS_SECRET);
    } catch {
      return next(new HttpError(401, 'The access token is invalid or expired.', 'UNAUTHENTICATED'));
    }

    if (typeof claims !== 'object' || !claims.sub || !claims.sid) {
      return next(new HttpError(401, 'The access token is invalid.', 'UNAUTHENTICATED'));
    }

    try {
      const session = await prisma.session.findFirst({
        where: {
          id: claims.sid,
          userId: claims.sub,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        include: { user: true },
      });

      if (!session || session.user.status !== 'ACTIVE') {
        return next(new HttpError(401, 'The session is no longer active.', 'UNAUTHENTICATED'));
      }

      req.auth = { user: session.user, sessionId: session.id };
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function requireRoles(...roles) {
  return function authorizeRole(req, res, next) {
    if (!req.auth || !roles.includes(req.auth.user.role)) {
      return next(new HttpError(403, 'You do not have permission to perform this action.', 'FORBIDDEN'));
    }
    return next();
  };
}
