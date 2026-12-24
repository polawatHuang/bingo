import { HttpError } from '../lib/http.js';
import { isAllowedFrontendOrigin } from '../config/frontend-origins.js';

export function requireFrontendOrigin(config) {
  return function checkFrontendOrigin(req, res, next) {
    const origin = req.get('origin');
    if (!isAllowedFrontendOrigin(origin, config)) {
      return next(new HttpError(403, 'Request origin is not allowed.', 'FORBIDDEN_ORIGIN'));
    }
    return next();
  };
}
