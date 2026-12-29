const express = require("express");
const aiController = require("../controllers/aiController");
const { protect } = require("../middleware/authMiddleware");
const { leafUpload } = require("../middleware/uploadMiddleware");
const { validateChatRequest, validateLeafAnalysisRequest } = require("../middleware/validator");

const router = express.Router();

router.use(protect);

router.post("/chat", validateChatRequest, aiController.chatWithAdvisor);
router.post("/leaf-analysis", leafUpload, validateLeafAnalysisRequest, aiController.analyzeLeaf);

module.exports = router;
