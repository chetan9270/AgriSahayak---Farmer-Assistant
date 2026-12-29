const express = require("express");
const farmController = require("../controllers/farmController");
const { protect } = require("../middleware/authMiddleware");
const { validateFarmPayload, validateObjectIdParam } = require("../middleware/validator");

const router = express.Router();

router.use(protect);

router.get("/options", farmController.getFarmMetadata);
router.get("/", farmController.listFarms);
router.post("/", validateFarmPayload, farmController.createFarm);
router.get("/:id", validateObjectIdParam("id"), farmController.getFarmById);
router.put("/:id", validateObjectIdParam("id"), validateFarmPayload, farmController.updateFarm);
router.delete("/:id", validateObjectIdParam("id"), farmController.deleteFarm);
router.patch("/:id/select", validateObjectIdParam("id"), farmController.selectFarm);

module.exports = router;
