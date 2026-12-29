const User = require("../models/User");
const OtpThrottle = require("../models/OtpThrottle");
const { env } = require("../config/env");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { signToken } = require("../utils/jwt");
const { maskMobile } = require("../utils/phone");
const { sendSuccess } = require("../utils/response");
const { sendVerificationOtp, checkVerificationOtp } = require("../services/otpService");

const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

const enforceOtpRateLimit = async (mobile, purpose) => {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - ONE_HOUR_MS);
  const cooldownMs = env.otpCooldownSeconds * 1000;

  let throttle = await OtpThrottle.findOne({ mobile, purpose });
  if (!throttle) {
    throttle = new OtpThrottle({
      mobile,
      purpose,
      requestTimestamps: [],
      expiresAt: new Date(now.getTime() + ONE_HOUR_MS),
    });
  }

  // Keep only timestamps from the last hour
  throttle.requestTimestamps = (throttle.requestTimestamps || []).filter(
    (ts) => ts.getTime() > oneHourAgo.getTime()
  );

  if (throttle.lastSentAt) {
    const elapsedMs = now.getTime() - throttle.lastSentAt.getTime();
    if (elapsedMs < cooldownMs) {
      const retryAfterSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
      throw new ApiError(
        429,
        `Please wait ${retryAfterSeconds} seconds before requesting another OTP.`,
        { errorCode: "OTP_COOLDOWN" }
      );
    }
  }

  if (throttle.requestTimestamps.length >= env.otpMaxPerHour) {
    throw new ApiError(
      429,
      `Maximum of ${env.otpMaxPerHour} OTP requests per hour reached. Please try again later.`,
      { errorCode: "OTP_RATE_LIMITED" }
    );
  }

  return throttle;
};

const registerSendOtp = asyncHandler(async (req, res) => {
  const { name, email, mobile } = req.validatedBody;

  const existingByMobile = await User.findOne({ mobile });
  if (existingByMobile) {
    throw new ApiError(409, "This mobile number is already registered. Please log in instead.", {
      errorCode: "MOBILE_ALREADY_EXISTS",
    });
  }

  const existingByEmail = await User.findOne({ email });
  if (existingByEmail) {
    throw new ApiError(409, "This email address is already registered.", {
      errorCode: "EMAIL_ALREADY_EXISTS",
    });
  }

  const throttle = await enforceOtpRateLimit(mobile, "register");

  // Send OTP via Twilio Verify BEFORE saving registration details
  await sendVerificationOtp(mobile);

  const now = new Date();
  const pendingExpiry = new Date(now.getTime() + env.otpPendingTtlMinutes * 60 * 1000);
  throttle.requestTimestamps.push(now);
  throttle.lastSentAt = now;
  throttle.failedVerifyAttempts = 0;
  throttle.pendingName = name;
  throttle.pendingEmail = email;
  throttle.pendingExpiresAt = pendingExpiry;
  throttle.expiresAt = new Date(now.getTime() + ONE_HOUR_MS);
  await throttle.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: `OTP sent to ${maskMobile(mobile)}. Verify it to finish creating your account.`,
    data: {
      mobile,
      maskedMobile: maskMobile(mobile),
      purpose: "register",
      cooldownSeconds: env.otpCooldownSeconds,
    },
  });
});

const registerVerifyOtp = asyncHandler(async (req, res) => {
  const { mobile, otp } = req.validatedBody;

  const throttle = await OtpThrottle.findOne({ mobile, purpose: "register" });
  if (!throttle || !throttle.pendingName || !throttle.pendingEmail) {
    throw new ApiError(
      400,
      "No pending registration found for this mobile number. Please submit the registration form again.",
      { errorCode: "REGISTRATION_NOT_FOUND" }
    );
  }

  if (throttle.pendingExpiresAt && throttle.pendingExpiresAt < new Date()) {
    throw new ApiError(400, "Registration OTP session expired. Please register again.", {
      errorCode: "OTP_EXPIRED",
    });
  }

  if (throttle.failedVerifyAttempts >= MAX_VERIFY_ATTEMPTS) {
    throw new ApiError(
      429,
      "Too many incorrect OTP attempts. Please request a new OTP.",
      { errorCode: "OTP_ATTEMPTS_EXCEEDED" }
    );
  }

  const checkResult = await checkVerificationOtp(mobile, otp);
  if (!checkResult.approved) {
    throttle.failedVerifyAttempts += 1;
    await throttle.save();
    throw new ApiError(400, "Incorrect or expired OTP. Please try again.", {
      errorCode: "INVALID_OTP",
    });
  }

  // Re-check uniqueness right before account creation
  const existing = await User.findOne({
    $or: [{ mobile }, { email: throttle.pendingEmail }],
  });
  if (existing) {
    await OtpThrottle.deleteOne({ _id: throttle._id });
    throw new ApiError(409, "An account with this mobile number or email already exists.", {
      errorCode: "ACCOUNT_ALREADY_EXISTS",
    });
  }

  const user = await User.create({
    name: throttle.pendingName,
    email: throttle.pendingEmail,
    mobile,
    isMobileVerified: true,
  });

  await OtpThrottle.deleteOne({ _id: throttle._id });

  const token = signToken(user);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Mobile verified and account created successfully.",
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

const loginSendOtp = asyncHandler(async (req, res) => {
  const { mobile } = req.validatedBody;

  const user = await User.findOne({ mobile });
  if (!user) {
    throw new ApiError(404, "No account found with this mobile number. Please register first.", {
      errorCode: "USER_NOT_FOUND",
    });
  }

  const throttle = await enforceOtpRateLimit(mobile, "login");
  await sendVerificationOtp(mobile);

  const now = new Date();
  throttle.requestTimestamps.push(now);
  throttle.lastSentAt = now;
  throttle.failedVerifyAttempts = 0;
  throttle.expiresAt = new Date(now.getTime() + ONE_HOUR_MS);
  await throttle.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: `Login OTP sent to ${maskMobile(mobile)}.`,
    data: {
      mobile,
      maskedMobile: maskMobile(mobile),
      purpose: "login",
      cooldownSeconds: env.otpCooldownSeconds,
    },
  });
});

const loginVerifyOtp = asyncHandler(async (req, res) => {
  const { mobile, otp } = req.validatedBody;

  const user = await User.findOne({ mobile });
  if (!user) {
    throw new ApiError(404, "No account found with this mobile number.", {
      errorCode: "USER_NOT_FOUND",
    });
  }

  const throttle = await OtpThrottle.findOne({ mobile, purpose: "login" });
  if (throttle && throttle.failedVerifyAttempts >= MAX_VERIFY_ATTEMPTS) {
    throw new ApiError(
      429,
      "Too many incorrect OTP attempts. Please request a new OTP.",
      { errorCode: "OTP_ATTEMPTS_EXCEEDED" }
    );
  }

  const checkResult = await checkVerificationOtp(mobile, otp);
  if (!checkResult.approved) {
    if (throttle) {
      throttle.failedVerifyAttempts += 1;
      await throttle.save();
    }
    throw new ApiError(400, "Incorrect or expired OTP. Please try again.", {
      errorCode: "INVALID_OTP",
    });
  }

  if (throttle) {
    throttle.failedVerifyAttempts = 0;
    await throttle.save();
  }

  const token = signToken(user);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Login successful.",
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: "User profile fetched.",
    data: {
      user: req.user.toSafeJSON(),
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  // Increment tokenVersion so previously issued JWTs are immediately revoked
  req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
  await req.user.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: "Logged out successfully.",
    data: {},
  });
});

module.exports = {
  registerSendOtp,
  registerVerifyOtp,
  loginSendOtp,
  loginVerifyOtp,
  getMe,
  logout,
};
