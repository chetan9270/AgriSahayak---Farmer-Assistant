const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    mobile: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    isMobileVerified: {
      type: Boolean,
      default: true,
    },
    selectedFarmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      default: null,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    mobile: this.mobile,
    isMobileVerified: this.isMobileVerified,
    selectedFarmId: this.selectedFarmId ? this.selectedFarmId.toString() : null,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model("User", userSchema);
