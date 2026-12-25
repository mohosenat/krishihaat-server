import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { aiController } from "./ai.controller.js";
import verifyToken from "../../middlewares/verifyToken.js";
import verifyUser from "../../middlewares/verifyUser.js";
import verifyOperator from "../../middlewares/verifyOperator.js";

const router = Router();

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please try again after 15 minutes.",
  },
});

router.post(
  "/batch-description",
  verifyToken,
  verifyOperator,
  aiRateLimiter,
  aiController.writeBatchDescription,
);

router.use(verifyToken, verifyUser);

router.post("/chat", aiRateLimiter, aiController.chatWithAssistant);

export default router;
