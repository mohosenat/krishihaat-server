import type { Request, Response } from "express";

import { orderService } from "./order.service.js";
import catchAsync from "../../utils/catchAsync.js";
import ApiError from "../../utils/ApiError.js";

const createOrder = catchAsync(async (req: Request, res: Response) => {
  const buyer = req.authUser;

  if (!buyer) {
    throw new ApiError(401, "Authentication required");
  }

  const order = await orderService.createOrder(req.body, {
    name: buyer.name,
    email: buyer.email,
  });

  res.status(201).json({
    success: true,
    message: "Order created successfully. Proceed to payment.",
    data: order,
  });
});

const getMyOrders = catchAsync(async (req: Request, res: Response) => {
  const buyer = req.authUser;

  if (!buyer) {
    throw new ApiError(401, "Authentication required");
  }

  const orders = await orderService.getMyOrders(buyer.email);

  res.status(200).json({
    success: true,
    message: "Your orders retrieved successfully",
    data: orders,
  });
});

const getOrdersByBatch = catchAsync(async (req: Request, res: Response) => {
  const operator = req.authUser;
  const batchId = req.params.id;

  if (!operator) {
    throw new ApiError(401, "Authentication required");
  }

  if (!batchId || Array.isArray(batchId)) {
    throw new ApiError(400, "Valid batch ID is required");
  }

  const orders = await orderService.getOrdersByBatch(batchId, operator.email);

  res.status(200).json({
    success: true,
    message: "Batch orders retrieved successfully",
    data: orders,
  });
});

export const orderController = {
  createOrder,
  getMyOrders,
  getOrdersByBatch,
};
