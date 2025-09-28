// Custom error class for API errors
class APIError extends Error {
  constructor(message, statusCode, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Handle validation errors
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map(error => ({
    field: error.path,
    message: error.message
  }));
  
  return new APIError('Validation Error', 400, errors);
};

// Handle duplicate key errors
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  
  return new APIError(
    `Duplicate value for ${field}: ${value}`,
    400
  );
};

// Handle JWT errors
const handleJWTError = (err) => {
  return new APIError('Invalid token', 401);
};

// Handle JWT expired errors
const handleJWTExpiredError = (err) => {
  return new APIError('Token expired', 401);
};

// Handle cast errors (invalid ObjectId)
const handleCastError = (err) => {
  return new APIError(`Invalid ${err.path}: ${err.value}`, 400);
};

// Global error handler middleware
const errorHandler = (err, req, res, next) => {
  let error = err;
  
  // Convert mongoose errors to API errors
  if (err.name === 'ValidationError') {
    error = handleValidationError(err);
  } else if (err.code === 11000) {
    error = handleDuplicateKeyError(err);
  } else if (err.name === 'JsonWebTokenError') {
    error = handleJWTError(err);
  } else if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError(err);
  } else if (err.name === 'CastError') {
    error = handleCastError(err);
  }
  
  // Log error in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      errors: error.errors
    });
  }
  
  // Send error response
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Internal Server Error',
    errors: error.errors || []
  });
};

// Not found middleware
const notFound = (req, res, next) => {
  const error = new APIError(`Not Found - ${req.originalUrl}`, 404);
  next(error);
};

// Async handler wrapper
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  APIError,
  errorHandler,
  notFound,
  asyncHandler
}; 