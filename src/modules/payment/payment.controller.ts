import type { Request, Response } from "express";

import { paymentService } from "./payment.service.js";
import catchAsync from "../../utils/catchAsync.js";
import ApiError from "../../utils/ApiError.js";

const createCheckoutSession = catchAsync(
  async (req: Request, res: Response) => {
    const buyer = req.authUser;

    if (!buyer) {
      throw new ApiError(401, "Authentication required");
    }

    const { orderId } = req.body as {
      orderId?: unknown;
    };

    if (typeof orderId !== "string" || !orderId.trim()) {
      throw new ApiError(400, "Valid order ID is required");
    }

    const checkout = await paymentService.createCheckoutSession(
      orderId,
      buyer.email,
    );

    res.status(200).json({
      success: true,
      message: "Checkout session created successfully",
      data: checkout,
    });
  },
);

const handleStripeWebhook = catchAsync(async (req: Request, res: Response) => {
  const signature = req.headers["stripe-signature"];

  if (typeof signature !== "string" || !signature) {
    throw new ApiError(400, "Stripe signature is missing");
  }

  if (!Buffer.isBuffer(req.body)) {
    throw new ApiError(400, "Invalid webhook request body");
  }

  const result = await paymentService.handleStripeWebhook(req.body, signature);

  res.status(200).json(result);
});

const getMyPayments = catchAsync(async (req: Request, res: Response) => {
  const buyer = req.authUser;

  if (!buyer) {
    throw new ApiError(401, "Authentication required");
  }

  const payments = await paymentService.getMyPayments(buyer.email);

  res.status(200).json({
    success: true,
    message: "Your payments retrieved successfully",
    data: payments,
  });
});

export const paymentController = {
  createCheckoutSession,
  handleStripeWebhook,
  getMyPayments,
};
