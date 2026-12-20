const env = require('../config/env');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for field "${err.path}".`;
    details = [{ field: err.path, message }];
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const field = fields[0] || 'field';
    message = `A record with that ${field} already exists.`;
    details = [{ field, message }];
  }

  // Mongoose validation error
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Malformed JSON body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error('[CloudPulse Error]', err);
  }

  const payload = {
    success: false,
    error: {
      message:
        statusCode >= 500 && env.nodeEnv === 'production'
          ? 'An unexpected server error occurred.'
          : message,
      ...(details ? { details } : {}),
    },
  };

  res.status(statusCode).json(payload);
}

module.exports = errorHandler;

