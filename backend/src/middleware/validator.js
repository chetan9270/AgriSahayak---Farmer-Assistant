const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const { normalizeIndianMobile } = require("../utils/phone");
const { AREA_UNITS, SOIL_TYPES, IRRIGATION_TYPES } = require("../models/Farm");
const { hasValidImageSignature } = require("./uploadMiddleware");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_REGEX = /^\d{4,8}$/;
const ALLOWED_LANGUAGES = new Set(["en", "hi", "mr"]);

const throwValidation = (errors, message = "Please correct the highlighted fields.") => {
  throw new ApiError(400, message, {
    errorCode: "VALIDATION_ERROR",
    errors,
  });
};

const isNonEmptyString = (val, min = 1, max = 500) => {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  return trimmed.length >= min && trimmed.length <= max;
};

const validateRegisterSendOtp = (req, _res, next) => {
  const { name, email, mobile } = req.body || {};
  const errors = [];

  if (!isNonEmptyString(name, 2, 80)) {
    errors.push({ field: "name", message: "Full name must be between 2 and 80 characters." });
  }

  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
    errors.push({ field: "email", message: "Enter a valid email address." });
  }

  const normalizedMobile = normalizeIndianMobile(String(mobile || ""));
  if (!normalizedMobile) {
    errors.push({
      field: "mobile",
      message: "Enter a valid 10-digit Indian mobile number.",
    });
  }

  if (errors.length > 0) return throwValidation(errors);

  req.validatedBody = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    mobile: normalizedMobile,
  };
  return next();
};

const validateLoginSendOtp = (req, _res, next) => {
  const { mobile } = req.body || {};
  const normalizedMobile = normalizeIndianMobile(String(mobile || ""));

  if (!normalizedMobile) {
    return throwValidation([
      { field: "mobile", message: "Enter a valid 10-digit Indian mobile number." },
    ]);
  }

  req.validatedBody = { mobile: normalizedMobile };
  return next();
};

const validateVerifyOtp = (req, _res, next) => {
  const { mobile, otp } = req.body || {};
  const errors = [];

  const normalizedMobile = normalizeIndianMobile(String(mobile || ""));
  if (!normalizedMobile) {
    errors.push({ field: "mobile", message: "Enter a valid 10-digit Indian mobile number." });
  }

  const cleanOtp = String(otp || "").trim();
  if (!OTP_REGEX.test(cleanOtp)) {
    errors.push({ field: "otp", message: "Enter a valid numeric OTP code (4 to 8 digits)." });
  }

  if (errors.length > 0) return throwValidation(errors);

  req.validatedBody = { mobile: normalizedMobile, otp: cleanOtp };
  return next();
};

const validateObjectIdParam = (paramName = "id") => (req, _res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(
      new ApiError(400, `Invalid ${paramName}.`, {
        errorCode: "INVALID_ID",
      })
    );
  }
  return next();
};

const validateFarmPayload = (req, _res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!isNonEmptyString(body.name, 2, 80)) {
    errors.push({ field: "name", message: "Farm name must be between 2 and 80 characters." });
  }
  if (!isNonEmptyString(body.state, 2, 60)) {
    errors.push({ field: "state", message: "State is required." });
  }
  if (!isNonEmptyString(body.district, 2, 60)) {
    errors.push({ field: "district", message: "District is required." });
  }
  if (!isNonEmptyString(body.village, 2, 80)) {
    errors.push({ field: "village", message: "Village is required." });
  }

  const area = Number(body.area);
  if (!Number.isFinite(area) || area <= 0 || area > 100000) {
    errors.push({ field: "area", message: "Area must be a positive number." });
  }

  if (!AREA_UNITS.includes(body.areaUnit)) {
    errors.push({
      field: "areaUnit",
      message: `Area unit must be one of: ${AREA_UNITS.join(", ")}.`,
    });
  }

  if (!SOIL_TYPES.includes(body.soilType)) {
    errors.push({
      field: "soilType",
      message: `Soil type must be one of: ${SOIL_TYPES.join(", ")}.`,
    });
  }

  if (!IRRIGATION_TYPES.includes(body.irrigationType)) {
    errors.push({
      field: "irrigationType",
      message: `Irrigation type must be one of: ${IRRIGATION_TYPES.join(", ")}.`,
    });
  }

  if (!isNonEmptyString(body.currentCrop, 2, 80)) {
    errors.push({ field: "currentCrop", message: "Current crop is required." });
  }

  let parsedSowingDate = null;
  if (body.sowingDate !== undefined && body.sowingDate !== null && String(body.sowingDate).trim() !== "") {
    const candidate = new Date(body.sowingDate);
    if (Number.isNaN(candidate.getTime())) {
      errors.push({ field: "sowingDate", message: "Sowing date must be a valid date (YYYY-MM-DD)." });
    } else {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      if (candidate > tomorrow) {
        errors.push({ field: "sowingDate", message: "Sowing date cannot be in the future." });
      }
      parsedSowingDate = candidate;
    }
  }

  if (errors.length > 0) return throwValidation(errors);

  req.validatedBody = {
    name: body.name.trim(),
    state: body.state.trim(),
    district: body.district.trim(),
    village: body.village.trim(),
    area: Number(area.toFixed(4)),
    areaUnit: body.areaUnit,
    soilType: body.soilType,
    irrigationType: body.irrigationType,
    currentCrop: body.currentCrop.trim(),
    sowingDate: parsedSowingDate,
  };
  return next();
};

const validateChatRequest = (req, _res, next) => {
  const { question, language = "en", farmId = null } = req.body || {};
  const errors = [];

  if (!isNonEmptyString(question, 3, 1000)) {
    errors.push({
      field: "question",
      message: "Question must be between 3 and 1000 characters.",
    });
  }

  const normalizedLang = String(language || "en").trim().toLowerCase();
  if (!ALLOWED_LANGUAGES.has(normalizedLang)) {
    errors.push({
      field: "language",
      message: "Language must be 'en' (English), 'hi' (Hindi), or 'mr' (Marathi).",
    });
  }

  if (farmId !== null && farmId !== undefined && farmId !== "") {
    if (!mongoose.Types.ObjectId.isValid(farmId)) {
      errors.push({ field: "farmId", message: "Invalid farm ID." });
    }
  }

  if (errors.length > 0) return throwValidation(errors);

  req.validatedBody = {
    question: question.trim(),
    language: normalizedLang,
    farmId: farmId || null,
  };
  return next();
};

const validateLeafAnalysisRequest = (req, _res, next) => {
  const { crop, language = "en", farmId = null } = req.body || {};
  const errors = [];

  if (!req.file) {
    errors.push({ field: "image", message: "Please upload a leaf photo (JPEG, PNG, or WebP)." });
  } else if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
    errors.push({
      field: "image",
      message: "The uploaded file content does not match a valid JPEG, PNG, or WebP image.",
    });
  }

  if (!isNonEmptyString(crop, 2, 80)) {
    errors.push({ field: "crop", message: "Please select or enter the crop name." });
  }

  const normalizedLang = String(language || "en").trim().toLowerCase();
  if (!ALLOWED_LANGUAGES.has(normalizedLang)) {
    errors.push({
      field: "language",
      message: "Language must be 'en' (English), 'hi' (Hindi), or 'mr' (Marathi).",
    });
  }

  if (farmId !== null && farmId !== undefined && farmId !== "") {
    if (!mongoose.Types.ObjectId.isValid(farmId)) {
      errors.push({ field: "farmId", message: "Invalid farm ID." });
    }
  }

  if (errors.length > 0) return throwValidation(errors);

  req.validatedBody = {
    crop: crop.trim(),
    language: normalizedLang,
    farmId: farmId || null,
  };
  return next();
};

const validateSchemeEligibilityRequest = (req, _res, next) => {
  const { farmId = null, state = null, answers = {} } = req.body || {};
  const errors = [];

  if (farmId !== null && farmId !== undefined && farmId !== "") {
    if (!mongoose.Types.ObjectId.isValid(farmId)) {
      errors.push({ field: "farmId", message: "Invalid farm ID." });
    }
  }

  if (state !== null && state !== undefined && state !== "" && typeof state !== "string") {
    errors.push({ field: "state", message: "State must be text." });
  }

  if (answers !== undefined && (typeof answers !== "object" || Array.isArray(answers) || answers === null)) {
    errors.push({ field: "answers", message: "Answers must be a key-value object." });
  }

  if (errors.length > 0) return throwValidation(errors);

  req.validatedBody = {
    farmId: farmId || null,
    state: typeof state === "string" && state.trim() ? state.trim() : null,
    answers: answers || {},
  };
  return next();
};

module.exports = {
  validateRegisterSendOtp,
  validateLoginSendOtp,
  validateVerifyOtp,
  validateObjectIdParam,
  validateFarmPayload,
  validateChatRequest,
  validateLeafAnalysisRequest,
  validateSchemeEligibilityRequest,
};
