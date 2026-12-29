const mongoose = require("mongoose");

const otpThrottleSchema = new mongoose.Schema(
  {
    mobile: {
      type: String,
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ["register", "login"],
      required: true,
    },
    requestTimestamps: {
      type: [Date],
      default: [],
    },
    lastSentAt: {
      type: Date,
      default: null,
    },
    failedVerifyAttempts: {
      type: Number,
      default: 0,
    },
    pendingName: {
      type: String,
      default: null,
      trim: true,
    },
    pendingEmail: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
    },
    pendingExpiresAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  {
    timestamps: true,
  }
);

otpThrottleSchema.index({ mobile: 1, purpose: 1 }, { unique: true });

module.exports = mongoose.model("OtpThrottle", otpThrottleSchema);
