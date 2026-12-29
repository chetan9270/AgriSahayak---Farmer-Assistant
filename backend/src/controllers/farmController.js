const { Farm, AREA_UNITS, SOIL_TYPES, IRRIGATION_TYPES } = require("../models/Farm");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/response");

const getOwnedFarmOrThrow = async (farmId, userId) => {
  const farm = await Farm.findOne({ _id: farmId, owner: userId });
  if (!farm) {
    throw new ApiError(404, "Farm not found.", {
      errorCode: "FARM_NOT_FOUND",
    });
  }
  return farm;
};

const getFarmMetadata = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    message: "Farm options fetched.",
    data: {
      areaUnits: AREA_UNITS,
      soilTypes: SOIL_TYPES,
      irrigationTypes: IRRIGATION_TYPES,
    },
  });
});

const listFarms = asyncHandler(async (req, res) => {
  const farms = await Farm.find({ owner: req.user._id }).sort({ createdAt: -1 });

  let selectedFarmId = req.user.selectedFarmId ? req.user.selectedFarmId.toString() : null;

  // Clear stale selectedFarmId if that farm no longer exists
  if (selectedFarmId && !farms.some((f) => f._id.toString() === selectedFarmId)) {
    selectedFarmId = farms.length > 0 ? farms[0]._id.toString() : null;
    req.user.selectedFarmId = selectedFarmId;
    await req.user.save();
  }

  return sendSuccess(res, {
    message: "Farms fetched successfully.",
    data: {
      farms: farms.map((farm) => farm.toSafeJSON()),
      selectedFarmId,
      totalCount: farms.length,
    },
  });
});

const getFarmById = asyncHandler(async (req, res) => {
  const farm = await getOwnedFarmOrThrow(req.params.id, req.user._id);

  return sendSuccess(res, {
    message: "Farm details fetched.",
    data: {
      farm: farm.toSafeJSON(),
      isSelected: req.user.selectedFarmId?.toString() === farm._id.toString(),
    },
  });
});

const createFarm = asyncHandler(async (req, res) => {
  const farm = await Farm.create({
    ...req.validatedBody,
    owner: req.user._id,
  });

  // Automatically select the first farm created
  if (!req.user.selectedFarmId) {
    req.user.selectedFarmId = farm._id;
    await req.user.save();
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: "Farm added successfully.",
    data: {
      farm: farm.toSafeJSON(),
      selectedFarmId: req.user.selectedFarmId?.toString() || null,
    },
  });
});

const updateFarm = asyncHandler(async (req, res) => {
  const farm = await getOwnedFarmOrThrow(req.params.id, req.user._id);

  Object.assign(farm, req.validatedBody);
  await farm.save();

  return sendSuccess(res, {
    message: "Farm updated successfully.",
    data: {
      farm: farm.toSafeJSON(),
      selectedFarmId: req.user.selectedFarmId?.toString() || null,
    },
  });
});

const deleteFarm = asyncHandler(async (req, res) => {
  const farm = await getOwnedFarmOrThrow(req.params.id, req.user._id);
  const deletedId = farm._id.toString();

  await Farm.deleteOne({ _id: farm._id, owner: req.user._id });

  if (req.user.selectedFarmId?.toString() === deletedId) {
    const nextFarm = await Farm.findOne({ owner: req.user._id }).sort({ createdAt: -1 });
    req.user.selectedFarmId = nextFarm ? nextFarm._id : null;
    await req.user.save();
  }

  return sendSuccess(res, {
    message: "Farm deleted successfully.",
    data: {
      deletedFarmId: deletedId,
      selectedFarmId: req.user.selectedFarmId?.toString() || null,
    },
  });
});

const selectFarm = asyncHandler(async (req, res) => {
  const farm = await getOwnedFarmOrThrow(req.params.id, req.user._id);

  req.user.selectedFarmId = farm._id;
  await req.user.save();

  return sendSuccess(res, {
    message: `${farm.name} is now your active farm.`,
    data: {
      farm: farm.toSafeJSON(),
      selectedFarmId: farm._id.toString(),
    },
  });
});

module.exports = {
  getFarmMetadata,
  listFarms,
  getFarmById,
  createFarm,
  updateFarm,
  deleteFarm,
  selectFarm,
  getOwnedFarmOrThrow,
};
