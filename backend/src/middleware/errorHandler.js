const multer = require("multer");
const { env } = require("../config/env");
const { sendError } = require("../utils/response");

const errorHandler = (err, _req, res, _next) => {
  // Multer file upload errors
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return sendError(res, {
        statusCode: 400,
        message: "Uploaded image must be 5 MB or smaller.",
        errorCode: "FILE_TOO_LARGE",
      });
    }
    return sendError(res, {
      statusCode: 400,
      message: err.message || "Invalid file upload.",
      errorCode: "FILE_UPLOAD_ERROR",
    });
  }

  // Mongoose invalid ObjectId
  if (err.name === "CastError") {
    return sendError(res, {
      statusCode: 400,
      message: "Invalid resource identifier.",
      errorCode: "INVALID_ID",
    });
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return sendError(res, {
      statusCode: 400,
      message: "Validation failed.",
      errorCode: "VALIDATION_ERROR",
      errors,
    });
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return sendError(res, {
      statusCode: 409,
      message: `An account or record with this ${field} already exists.`,
      errorCode: "DUPLICATE_RESOURCE",
    });
  }

  // JWT errors
  if (err.name === "TokenExpiredError") {
    return sendError(res, {
      statusCode: 401,
      message: "Your session has expired. Please log in again.",
      errorCode: "TOKEN_EXPIRED",
    });
  }

  if (err.name === "JsonWebTokenError") {
    return sendError(res, {
      statusCode: 401,
      message: "Invalid authentication token. Please log in again.",
      errorCode: "INVALID_TOKEN",
    });
  }

  // Invalid JSON request body
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return sendError(res, {
      statusCode: 400,
      message: "Malformed JSON payload.",
      errorCode: "INVALID_JSON",
    });
  }

  // Known operational errors
  if (err.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode || 500,
      message: err.message,
      errorCode: err.errorCode || "REQUEST_ERROR",
      errors: err.errors || [],
    });
  }

  // Log unexpected server errors internally (never return stack traces or secrets)
  if (!env.isProduction) {
    console.error("[Unexpected Error]", err.message);
    if (err.stack) {
      console.error(err.stack);
    }
  } else {
    console.error("[Unexpected Error]", err.name, err.message);
  }

  return sendError(res, {
    statusCode: 500,
    message: "Something went wrong on the server. Please try again later.",
    errorCode: "INTERNAL_ERROR",
  });
};

module.exports = errorHandler;
