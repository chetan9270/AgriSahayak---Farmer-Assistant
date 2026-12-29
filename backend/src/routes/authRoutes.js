const express = require("express");
const authController = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const {
  validateRegisterSendOtp,
  validateLoginSendOtp,
  validateVerifyOtp,
} = require("../middleware/validator");

const router = express.Router();

router.post("/register/send-otp", validateRegisterSendOtp, authController.registerSendOtp);
router.post("/register/verify-otp", validateVerifyOtp, authController.registerVerifyOtp);
router.post("/login/send-otp", validateLoginSendOtp, authController.loginSendOtp);
router.post("/login/verify-otp", validateVerifyOtp, authController.loginVerifyOtp);

router.get("/me", protect, authController.getMe);
router.post("/logout", protect, authController.logout);

module.exports = router;
