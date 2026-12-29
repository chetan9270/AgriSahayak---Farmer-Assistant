const twilio = require("twilio");
const { env } = require("../config/env");
const ApiError = require("../utils/ApiError");

let cachedClient = null;

const getTwilioClient = () => {
  if (!env.twilioAccountSid || !env.twilioAuthToken || !env.twilioVerifyServiceSid) {
    throw new ApiError(
      503,
      "OTP service is not configured on the server. Set Twilio Verify credentials in backend/.env.",
      { errorCode: "OTP_SERVICE_NOT_CONFIGURED" }
    );
  }

  if (!cachedClient) {
    cachedClient = twilio(env.twilioAccountSid, env.twilioAuthToken);
  }

  return cachedClient;
};

const mapTwilioError = (error, fallbackMessage) => {
  const code = error?.code;

  // Twilio Verify common errors
  if (code === 60200 || code === 21211) {
    return new ApiError(400, "Invalid mobile number format.", { errorCode: "INVALID_MOBILE" });
  }
  if (code === 60202 || code === 60203) {
    return new ApiError(429, "Too many OTP attempts. Please wait and try again later.", {
      errorCode: "OTP_RATE_LIMITED",
    });
  }
  if (code === 60204 || code === 21608) {
    return new ApiError(
      400,
      "SMS could not be delivered to this number. Check your Twilio Verify settings or verified caller IDs.",
      { errorCode: "OTP_DELIVERY_FAILED" }
    );
  }
  if (code === 20404) {
    return new ApiError(400, "OTP expired or not found. Please request a new OTP.", {
      errorCode: "OTP_EXPIRED",
    });
  }
  if (code === 20003) {
    return new ApiError(503, "OTP provider authentication failed. Check Twilio credentials.", {
      errorCode: "OTP_SERVICE_AUTH_FAILED",
    });
  }

  console.error("[Twilio Verify Error]", code || error?.status, error?.message);
  return new ApiError(502, fallbackMessage, { errorCode: "OTP_PROVIDER_ERROR" });
};

const sendVerificationOtp = async (mobile) => {
  const client = getTwilioClient();

  try {
    const verification = await client.verify.v2
      .services(env.twilioVerifyServiceSid)
      .verifications.create({
        to: mobile,
        channel: "sms",
      });

    return {
      status: verification.status,
      sid: verification.sid,
    };
  } catch (error) {
    if (error.isOperational) throw error;
    throw mapTwilioError(error, "Unable to send OTP right now. Please try again shortly.");
  }
};

const checkVerificationOtp = async (mobile, code) => {
  const client = getTwilioClient();

  try {
    const check = await client.verify.v2
      .services(env.twilioVerifyServiceSid)
      .verificationChecks.create({
        to: mobile,
        code,
      });

    return {
      approved: check.status === "approved",
      status: check.status,
    };
  } catch (error) {
    if (error.isOperational) throw error;
    throw mapTwilioError(error, "Unable to verify OTP right now. Please try again shortly.");
  }
};

module.exports = {
  sendVerificationOtp,
  checkVerificationOtp,
};
