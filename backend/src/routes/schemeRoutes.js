const express = require("express");
const schemeController = require("../controllers/schemeController");
const { protect } = require("../middleware/authMiddleware");
const {
  validateObjectIdParam,
  validateSchemeEligibilityRequest,
} = require("../middleware/validator");

const router = express.Router();

router.use(protect);

router.get("/", schemeController.listSchemes);
router.post("/check-eligibility", validateSchemeEligibilityRequest, schemeController.checkEligibilityAll);
router.get("/:id", validateObjectIdParam("id"), schemeController.getSchemeById);
router.post(
  "/:id/check-eligibility",
  validateObjectIdParam("id"),
  validateSchemeEligibilityRequest,
  schemeController.checkEligibilitySingle
);

module.exports = router;
