import { HttpError } from '../lib/http.js';

export function requireFrontendOrigin(config) {
  return function checkFrontendOrigin(req, res, next) {
    const origin = req.get('origin');
    if (origin !== config.FRONTEND_URL) {
      return next(new HttpError(403, 'Request origin is not allowed.', 'FORBIDDEN_ORIGIN'));
    }
    return next();
  };
}
