import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';

export function hashRefreshToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function createRefreshToken() {
  return randomBytes(48).toString('base64url');
}

export function createSessionId() {
  return randomUUID();
}

export function refreshTokenMatches(token, expectedHash) {
  const actual = Buffer.from(hashRefreshToken(token), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function createAccessToken(user, sessionId, config) {
  return jwt.sign(
    { role: user.role, sid: sessionId },
    config.JWT_ACCESS_SECRET,
    { subject: user.id, expiresIn: config.JWT_ACCESS_EXPIRES_IN },
  );
}
