import { Router } from "express";

import { orderController } from "./order.controller.js";
import verifyToken from "../../middlewares/verifyToken.js";
import verifyUser from "../../middlewares/verifyUser.js";
import verifyOperator from "../../middlewares/verifyOperator.js";

const router = Router();

// Buyer routes
router.post("/", verifyToken, verifyUser, orderController.createOrder);

router.get("/my", verifyToken, verifyUser, orderController.getMyOrders);

// Operator routes
router.get(
  "/batch/:id",
  verifyToken,
  verifyOperator,
  orderController.getOrdersByBatch,
);

export default router;
