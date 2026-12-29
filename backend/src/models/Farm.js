const mongoose = require("mongoose");

const AREA_UNITS = ["acre", "hectare", "bigha", "guntha"];
const SOIL_TYPES = ["Alluvial", "Black (Regur)", "Red", "Laterite", "Sandy", "Loamy", "Clay", "Other"];
const IRRIGATION_TYPES = ["Rainfed", "Canal", "Borewell", "Well", "Drip", "Sprinkler", "Pond/Tank", "Other"];

const AREA_TO_ACRES = {
  acre: 1,
  hectare: 2.47105,
  bigha: 0.625, // Approximate common conversion; actual bigha varies by state
  guntha: 0.025,
};

const farmSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    district: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    village: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    area: {
      type: Number,
      required: true,
      min: 0.01,
      max: 100000,
    },
    areaUnit: {
      type: String,
      enum: AREA_UNITS,
      required: true,
      default: "acre",
    },
    soilType: {
      type: String,
      enum: SOIL_TYPES,
      required: true,
    },
    irrigationType: {
      type: String,
      enum: IRRIGATION_TYPES,
      required: true,
    },
    currentCrop: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    sowingDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

farmSchema.methods.getAreaInAcres = function getAreaInAcres() {
  const factor = AREA_TO_ACRES[this.areaUnit] || 1;
  return Number((this.area * factor).toFixed(4));
};

farmSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    state: this.state,
    district: this.district,
    village: this.village,
    area: this.area,
    areaUnit: this.areaUnit,
    areaInAcres: this.getAreaInAcres(),
    soilType: this.soilType,
    irrigationType: this.irrigationType,
    currentCrop: this.currentCrop,
    sowingDate: this.sowingDate ? this.sowingDate.toISOString().split("T")[0] : null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const Farm = mongoose.model("Farm", farmSchema);

module.exports = {
  Farm,
  AREA_UNITS,
  SOIL_TYPES,
  IRRIGATION_TYPES,
  AREA_TO_ACRES,
};
