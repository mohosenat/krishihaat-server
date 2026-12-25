import { Router } from "express";

import { userController } from "./user.controller.js";
import verifyToken from "../../middlewares/verifyToken.js";
import verifyAdmin from "../../middlewares/verifyAdmin.js";

const router = Router();

router.use(verifyToken);

router.get("/me", userController.getMyProfile);
router.patch("/me", userController.updateMyProfile);
router.post("/request-operator", userController.requestOperator);
router.patch(
  "/:id/verification",
  verifyAdmin,
  userController.setOperatorVerification,
);

export default router;
