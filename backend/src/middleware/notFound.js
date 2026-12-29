const ApiError = require("../utils/ApiError");

const notFound = (req, _res, next) => {
  next(
    new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, {
      errorCode: "NOT_FOUND",
    })
  );
};

module.exports = notFound;
