import { Router } from "express";
import verifyToken from "../../middlewares/verifyToken.js";
import verifyAdmin from "../../middlewares/verifyAdmin.js";
import { adminController } from "./admin.controller.js";

const router = Router();

router.use(verifyToken, verifyAdmin);
router.get("/overview", adminController.getOverview);
router.get("/users", adminController.getUsers);
router.patch(
  "/users/:id/verification",
  adminController.setOperatorVerification,
);
router.get("/batches", adminController.getBatches);
router.get("/transactions", adminController.getTransactions);

export default router;
