import { Router } from "express";

import { paymentController } from "./payment.controller.js";
import verifyToken from "../../middlewares/verifyToken.js";
import verifyUser from "../../middlewares/verifyUser.js";

const router = Router();

// Stripe webhook: signature verification is handled in the controller.
router.post("/webhook", paymentController.handleStripeWebhook);

// Protected buyer routes
router.use(verifyToken, verifyUser);

router.post("/checkout", paymentController.createCheckoutSession);

router.get("/my", paymentController.getMyPayments);

export default router;
