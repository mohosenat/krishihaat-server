import { Router } from "express";
import { batchController } from "./batch.controller.js";
import verifyToken from "../../middlewares/verifyToken.js";
import verifyOperator from "../../middlewares/verifyOperator.js";
import verifyOperatorRole from "../../middlewares/verifyOperatorRole.js";

const router = Router();

// Public routes
router.get("/", batchController.getAllBatches);
router.get("/categories", batchController.getBatchCategories);
router.get("/districts", batchController.getBatchDistricts);

// Operator routes
router.get(
  "/stats",
  verifyToken,
  verifyOperatorRole,
  batchController.getMyStats,
);

router.get(
  "/my-batches",
  verifyToken,
  verifyOperatorRole,
  batchController.getMyBatches,
);

router.post("/", verifyToken, verifyOperator, batchController.createBatch);

router.patch(
  "/:id/status",
  verifyToken,
  verifyOperator,
  batchController.updateMyBatchStatus,
);

router.delete(
  "/:id",
  verifyToken,
  verifyOperator,
  batchController.deleteMyBatch,
);

router.patch(
  "/:id",
  verifyToken,
  verifyOperator,
  batchController.updateMyBatch,
);

// Dynamic route must stay after specific routes
router.get("/:id", batchController.getBatchById);

export default router;
