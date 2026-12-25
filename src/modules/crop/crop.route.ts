import { Router } from "express";

import { cropController } from "./crop.controller.js";
import verifyToken from "../../middlewares/verifyToken.js";
import verifyAdmin from "../../middlewares/verifyAdmin.js";

const router = Router();

// Public route
router.get("/active", cropController.getActiveCrops);

// Admin routes
router.get("/", verifyToken, verifyAdmin, cropController.getAllCrops);

router.post("/", verifyToken, verifyAdmin, cropController.createCrop);

router.patch("/:id", verifyToken, verifyAdmin, cropController.updateCrop);

router.delete("/:id", verifyToken, verifyAdmin, cropController.deleteCrop);

export default router;
