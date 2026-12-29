const axios = require("axios");
const FormData = require("form-data");
const { env } = require("../config/env");
const ApiError = require("../utils/ApiError");

const aiClient = axios.create({
  baseURL: env.aiServiceUrl,
  timeout: env.aiRequestTimeoutMs,
});

const handleAiServiceError = (error, defaultMessage) => {
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return new ApiError(
      504,
      "The AI service took too long to respond. Please try again in a moment.",
      { errorCode: "AI_SERVICE_TIMEOUT" }
    );
  }

  if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND") {
    return new ApiError(
      503,
      "The AI service is currently unavailable. Please make sure the FastAPI server is running.",
      { errorCode: "AI_SERVICE_UNAVAILABLE" }
    );
  }

  const status = error.response?.status;
  const remoteData = error.response?.data;
  const remoteMessage = remoteData?.message || remoteData?.detail;
  const remoteCode = remoteData?.errorCode;

  if (status && status >= 400 && status < 600) {
    return new ApiError(status, remoteMessage || defaultMessage, {
      errorCode: remoteCode || "AI_SERVICE_ERROR",
    });
  }

  console.error("[AI Service Error]", error.message);
  return new ApiError(502, defaultMessage, { errorCode: "AI_SERVICE_ERROR" });
};

const askCropAdvisory = async ({ question, language, farm }) => {
  try {
    const response = await aiClient.post("/chat", {
      question,
      language,
      farm: farm
        ? {
            name: farm.name,
            state: farm.state,
            district: farm.district,
            village: farm.village,
            area: farm.area,
            areaUnit: farm.areaUnit,
            soilType: farm.soilType,
            irrigationType: farm.irrigationType,
            currentCrop: farm.currentCrop,
            sowingDate: farm.sowingDate,
          }
        : null,
    });

    if (!response.data?.success) {
      throw new ApiError(502, response.data?.message || "Unexpected AI chat response.", {
        errorCode: response.data?.errorCode || "AI_SERVICE_ERROR",
      });
    }

    return response.data.data;
  } catch (error) {
    if (error.isOperational) throw error;
    throw handleAiServiceError(error, "Could not get crop advisory right now. Please try again.");
  }
};

const analyzeLeafImage = async ({ file, crop, language, farm }) => {
  const form = new FormData();
  form.append("image", file.buffer, {
    filename: file.originalname || "leaf.jpg",
    contentType: file.mimetype,
  });
  form.append("crop", crop);
  form.append("language", language);

  if (farm) {
    form.append("farm_context", JSON.stringify(farm));
  }

  try {
    const response = await aiClient.post("/leaf-analysis", form, {
      headers: form.getHeaders(),
      maxContentLength: 6 * 1024 * 1024,
      maxBodyLength: 6 * 1024 * 1024,
    });

    if (!response.data?.success) {
      throw new ApiError(502, response.data?.message || "Unexpected leaf analysis response.", {
        errorCode: response.data?.errorCode || "AI_SERVICE_ERROR",
      });
    }

    return response.data.data;
  } catch (error) {
    if (error.isOperational) throw error;
    throw handleAiServiceError(error, "Could not analyze the leaf image right now. Please try again.");
  }
};

const getAiHealth = async () => {
  try {
    const response = await aiClient.get("/health", { timeout: 5000 });
    return response.data?.data || response.data;
  } catch {
    return null;
  }
};

module.exports = {
  askCropAdvisory,
  analyzeLeafImage,
  getAiHealth,
};
