const sendSuccess = (res, { statusCode = 200, message = "Success", data = {} } = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const sendError = (
  res,
  { statusCode = 500, message = "Internal server error", errorCode = "INTERNAL_ERROR", errors = [] } = {}
) => {
  const payload = {
    success: false,
    message,
    errorCode,
  };

  if (Array.isArray(errors) && errors.length > 0) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
};

module.exports = { sendSuccess, sendError };
