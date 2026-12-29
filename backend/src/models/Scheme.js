const mongoose = require("mongoose");

const additionalQuestionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    helpText: { type: String, default: "", trim: true },
    type: { type: String, enum: ["boolean", "select", "number"], required: true },
    options: { type: [String], default: [] },
    operator: {
      type: String,
      enum: ["equals", "in", "lte", "gte"],
      required: true,
    },
    expectedValue: { type: mongoose.Schema.Types.Mixed, required: true },
    passReason: { type: String, required: true },
    failReason: { type: String, required: true },
  },
  { _id: false }
);

const schemeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    shortName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    level: {
      type: String,
      enum: ["central", "state"],
      required: true,
    },
    states: {
      type: [String],
      default: ["ALL"],
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    benefits: {
      type: [String],
      default: [],
    },
    eligibilitySummary: {
      type: [String],
      default: [],
    },
    requiredDocuments: {
      type: [String],
      default: [],
    },
    applicationSteps: {
      type: [String],
      default: [],
    },
    officialUrl: {
      type: String,
      required: true,
      trim: true,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    dataStatus: {
      type: String,
      enum: ["verified", "unverified_sample"],
      default: "unverified_sample",
    },
    verificationDate: {
      type: Date,
      default: null,
    },
    sourceNote: {
      type: String,
      default: "Unverified sample entry. Verify latest terms on the official government portal before applying.",
    },
    rules: {
      minAreaAcres: { type: Number, default: null },
      maxAreaAcres: { type: Number, default: null },
      allowedCrops: { type: [String], default: [] },
      allowedSoilTypes: { type: [String], default: [] },
      allowedIrrigationTypes: { type: [String], default: [] },
      additionalQuestions: { type: [additionalQuestionSchema], default: [] },
    },
  },
  {
    timestamps: true,
  }
);

schemeSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    code: this.code,
    name: this.name,
    shortName: this.shortName,
    category: this.category,
    level: this.level,
    states: this.states,
    description: this.description,
    benefits: this.benefits,
    eligibilitySummary: this.eligibilitySummary,
    requiredDocuments: this.requiredDocuments,
    applicationSteps: this.applicationSteps,
    officialUrl: this.officialUrl,
    verified: this.verified,
    dataStatus: this.dataStatus,
    verificationDate: this.verificationDate ? this.verificationDate.toISOString().split("T")[0] : null,
    sourceNote: this.sourceNote,
    rules: {
      minAreaAcres: this.rules?.minAreaAcres ?? null,
      maxAreaAcres: this.rules?.maxAreaAcres ?? null,
      allowedCrops: this.rules?.allowedCrops || [],
      allowedSoilTypes: this.rules?.allowedSoilTypes || [],
      allowedIrrigationTypes: this.rules?.allowedIrrigationTypes || [],
      additionalQuestions: (this.rules?.additionalQuestions || []).map((q) => ({
        key: q.key,
        label: q.label,
        helpText: q.helpText,
        type: q.type,
        options: q.options || [],
      })),
    },
  };
};

module.exports = mongoose.model("Scheme", schemeSchema);
