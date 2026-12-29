const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyToken } = require("../utils/jwt");

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required. Please log in.", {
      errorCode: "MISSING_TOKEN",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Authentication token is missing.", {
      errorCode: "MISSING_TOKEN",
    });
  }

  const decoded = verifyToken(token);
  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new ApiError(401, "Account not found. Please log in again.", {
      errorCode: "USER_NOT_FOUND",
    });
  }

  if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
    throw new ApiError(401, "This session has been logged out. Please log in again.", {
      errorCode: "TOKEN_REVOKED",
    });
  }

  req.user = user;
  next();
});

module.exports = { protect };
