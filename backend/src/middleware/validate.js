import { HttpError } from '../lib/http.js';

export function validateBody(schema) {
  return function bodyValidator(req, res, next) {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ');
      return next(new HttpError(400, message, 'VALIDATION_ERROR'));
    }

    req.validatedBody = result.data;
    return next();
  };
}
