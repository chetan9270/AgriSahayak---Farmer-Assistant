const Scheme = require("../models/Scheme");
const { Farm } = require("../models/Farm");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/response");
const { evaluateSchemeEligibility } = require("../services/schemeEligibilityService");

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildStateQuery = (state) => {
  if (!state) return {};
  return {
    $or: [
      { states: { $regex: /^ALL$/i } },
      { states: { $regex: new RegExp(`^${escapeRegex(state.trim())}$`, "i") } },
    ],
  };
};

const listSchemes = asyncHandler(async (req, res) => {
  const { state, search, category } = req.query;
  const filter = {};

  Object.assign(filter, buildStateQuery(state));

  if (category && category.trim()) {
    filter.category = { $regex: new RegExp(`^${escapeRegex(category.trim())}$`, "i") };
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    const searchOr = [{ name: regex }, { shortName: regex }, { description: regex }, { category: regex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  const schemes = await Scheme.find(filter).sort({ verified: -1, level: 1, name: 1 });

  return sendSuccess(res, {
    message: "Schemes fetched successfully.",
    data: {
      schemes: schemes.map((scheme) => scheme.toSafeJSON()),
      totalCount: schemes.length,
    },
  });
});

const getSchemeById = asyncHandler(async (req, res) => {
  const scheme = await Scheme.findById(req.params.id);
  if (!scheme) {
    throw new ApiError(404, "Scheme not found.", {
      errorCode: "SCHEME_NOT_FOUND",
    });
  }

  return sendSuccess(res, {
    message: "Scheme details fetched.",
    data: {
      scheme: scheme.toSafeJSON(),
    },
  });
});

const checkEligibilityAll = asyncHandler(async (req, res) => {
  const { farmId, state, answers } = req.validatedBody;

  let farm = null;
  const targetFarmId = farmId || req.user.selectedFarmId;
  if (targetFarmId) {
    farm = await Farm.findOne({ _id: targetFarmId, owner: req.user._id });
    if (farmId && !farm) {
      throw new ApiError(404, "Selected farm not found.", {
        errorCode: "FARM_NOT_FOUND",
      });
    }
  }

  const effectiveState = state || farm?.state || null;
  const schemes = await Scheme.find(buildStateQuery(effectiveState)).sort({
    verified: -1,
    level: 1,
    name: 1,
  });

  const results = schemes.map((scheme) => {
    const schemeAnswers =
      answers && typeof answers[scheme._id.toString()] === "object"
        ? answers[scheme._id.toString()]
        : answers || {};

    return {
      scheme: scheme.toSafeJSON(),
      eligibility: evaluateSchemeEligibility(scheme, {
        farm,
        state: effectiveState,
        answers: schemeAnswers,
      }),
    };
  });

  return sendSuccess(res, {
    message: "Eligibility check completed using rule-based criteria.",
    data: {
      results,
      usedFarm: farm ? farm.toSafeJSON() : null,
      usedState: effectiveState,
    },
  });
});

const checkEligibilitySingle = asyncHandler(async (req, res) => {
  const { farmId, state, answers } = req.validatedBody;

  const scheme = await Scheme.findById(req.params.id);
  if (!scheme) {
    throw new ApiError(404, "Scheme not found.", {
      errorCode: "SCHEME_NOT_FOUND",
    });
  }

  let farm = null;
  const targetFarmId = farmId || req.user.selectedFarmId;
  if (targetFarmId) {
    farm = await Farm.findOne({ _id: targetFarmId, owner: req.user._id });
    if (farmId && !farm) {
      throw new ApiError(404, "Selected farm not found.", {
        errorCode: "FARM_NOT_FOUND",
      });
    }
  }

  const effectiveState = state || farm?.state || null;
  const eligibility = evaluateSchemeEligibility(scheme, {
    farm,
    state: effectiveState,
    answers,
  });

  return sendSuccess(res, {
    message: "Scheme eligibility checked.",
    data: {
      scheme: scheme.toSafeJSON(),
      eligibility,
      usedFarm: farm ? farm.toSafeJSON() : null,
      usedState: effectiveState,
    },
  });
});

module.exports = {
  listSchemes,
  getSchemeById,
  checkEligibilityAll,
  checkEligibilitySingle,
};
