const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction: process.env.NODE_ENV === "production",
  port: toPositiveInt(process.env.PORT, 5000),
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  mongodbUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || "",
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || "",
  twilioVerifyServiceSid: process.env.TWILIO_VERIFY_SERVICE_SID || "",
  otpCooldownSeconds: toPositiveInt(process.env.OTP_COOLDOWN_SECONDS, 60),
  otpMaxPerHour: toPositiveInt(process.env.OTP_MAX_PER_HOUR, 5),
  otpPendingTtlMinutes: toPositiveInt(process.env.OTP_PENDING_TTL_MINUTES, 15),
  aiServiceUrl: (process.env.AI_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/+$/, ""),
  aiRequestTimeoutMs: toPositiveInt(process.env.AI_REQUEST_TIMEOUT_MS, 45000),
};

const validateCoreEnv = () => {
  const missing = [];
  if (!env.mongodbUri) missing.push("MONGODB_URI");
  if (!env.jwtSecret) missing.push("JWT_SECRET");

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  if (env.jwtSecret.length < 16) {
    throw new Error("JWT_SECRET must be at least 16 characters long.");
  }
};

module.exports = { env, validateCoreEnv };
