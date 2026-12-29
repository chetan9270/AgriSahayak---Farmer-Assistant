const { Farm } = require("../models/Farm");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/response");
const { askCropAdvisory, analyzeLeafImage } = require("../services/aiService");

const resolveFarmContext = async (user, requestedFarmId) => {
  const targetFarmId = requestedFarmId || user.selectedFarmId;
  if (!targetFarmId) return null;

  const farm = await Farm.findOne({ _id: targetFarmId, owner: user._id });

  // Reject explicitly requested farm IDs that do not belong to the user
  if (requestedFarmId && !farm) {
    throw new ApiError(404, "Selected farm not found.", {
      errorCode: "FARM_NOT_FOUND",
    });
  }

  return farm ? farm.toSafeJSON() : null;
};

const chatWithAdvisor = asyncHandler(async (req, res) => {
  const { question, language, farmId } = req.validatedBody;
  const farm = await resolveFarmContext(req.user, farmId);

  const result = await askCropAdvisory({ question, language, farm });

  return sendSuccess(res, {
    message: "Crop advisory generated.",
    data: {
      ...result,
      usedFarm: farm
        ? {
            id: farm.id,
            name: farm.name,
            state: farm.state,
            district: farm.district,
            currentCrop: farm.currentCrop,
          }
        : null,
    },
  });
});

const analyzeLeaf = asyncHandler(async (req, res) => {
  const { crop, language, farmId } = req.validatedBody;
  const farm = await resolveFarmContext(req.user, farmId);

  const result = await analyzeLeafImage({
    file: req.file,
    crop,
    language,
    farm,
  });

  // Explicitly dereference the in-memory image buffer after forwarding
  req.file.buffer = null;

  return sendSuccess(res, {
    message: "Leaf analysis completed.",
    data: {
      ...result,
      crop,
      usedFarm: farm
        ? {
            id: farm.id,
            name: farm.name,
            state: farm.state,
            district: farm.district,
          }
        : null,
    },
  });
});

module.exports = {
  chatWithAdvisor,
  analyzeLeaf,
};
