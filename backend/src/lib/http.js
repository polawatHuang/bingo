export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Request body must contain valid JSON.' },
    });
  }

  if (error.code === 'P2002') {
    return res.status(409).json({
      error: { code: 'CONFLICT', message: 'A record with those details already exists.' },
    });
  }

  if (error.code === 'P2003' || error.code === 'P2025') {
    return res.status(409).json({
      error: { code: 'CONFLICT', message: 'The record cannot be changed because it is in use or no longer exists.' },
    });
  }

  const status = error.status ?? 500;
  const code = error.code ?? 'INTERNAL_SERVER_ERROR';

  if (status >= 500) {
    console.error(JSON.stringify({
      level: 'error',
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      message: error.message,
      stack: error.stack,
    }));
  }

  return res.status(status).json({
    error: {
      code,
      message: status >= 500 ? 'An unexpected server error occurred.' : error.message,
    },
  });
}
