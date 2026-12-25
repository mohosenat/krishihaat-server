import mongoose from "mongoose";

import Order from "./order.model.js";
import Batch from "../batch/batch.model.js";
import ApiError from "../../utils/ApiError.js";
import generateTranId from "../../utils/generateTranId.js";

interface CreateOrderPayload {
  batchId: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  quantityKg: number;
}

interface BuyerInfo {
  name: string;
  email: string;
}

const createOrder = async (payload: CreateOrderPayload, buyer: BuyerInfo) => {
  // Validate batch ID
  if (!mongoose.isValidObjectId(payload.batchId)) {
    throw new ApiError(400, "Invalid batch ID");
  }

  // Find batch
  const batch = await Batch.findById(payload.batchId);

  if (!batch) {
    throw new ApiError(404, "Batch not found");
  }

  // Check batch status
  if (batch.status !== "open") {
    throw new ApiError(400, "This batch is not available for ordering");
  }

  // Check harvest date
  if (batch.harvestDate <= new Date()) {
    throw new ApiError(400, "Harvest date has already passed");
  }

  // Check available stock
  if (batch.availableKg <= 0) {
    throw new ApiError(400, "This batch is sold out");
  }

  // Validate quantity
  if (
    !Number.isInteger(payload.quantityKg) ||
    payload.quantityKg < batch.minOrderKg
  ) {
    throw new ApiError(400, `Minimum order quantity is ${batch.minOrderKg} kg`);
  }

  if (payload.quantityKg > batch.availableKg) {
    throw new ApiError(400, `Only ${batch.availableKg} kg is available`);
  }

  // Validate buyer information
  if (
    !payload.buyerPhone.trim() ||
    !payload.deliveryAddress.trim() ||
    !payload.deliveryDistrict.trim()
  ) {
    throw new ApiError(400, "Complete delivery information is required");
  }

  // Calculate total amount on server
  const totalAmount =
    payload.quantityKg * batch.pricePerKg + batch.deliveryCharge;

  // Generate unique transaction ID
  const tranId = generateTranId();

  // Create pending order
  const order = await Order.create({
    batchId: batch._id,
    batchTitle: batch.title,
    cropName: batch.cropName,
    image: batch.image,
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail,
    farmName: batch.farmName,

    buyerName: buyer.name,
    buyerEmail: buyer.email,

    buyerPhone: payload.buyerPhone.trim(),
    deliveryAddress: payload.deliveryAddress.trim(),
    deliveryDistrict: payload.deliveryDistrict.trim(),

    quantityKg: payload.quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge: batch.deliveryCharge,
    totalAmount,

    status: "pending",
    paymentStatus: "unpaid",
    tranId,
  });

  return order;
};

// Get orders belonging to the logged-in buyer
const getMyOrders = async (buyerEmail: string) => {
  return Order.find({
    buyerEmail,
  }).sort({ createdAt: -1 });
};

// Get orders belonging to an operator's batch
const getOrdersByBatch = async (batchId: string, operatorEmail: string) => {
  if (!mongoose.isValidObjectId(batchId)) {
    throw new ApiError(400, "Invalid batch ID");
  }

  // Verify batch ownership
  const batch = await Batch.findOne({
    _id: batchId,
    operatorEmail,
  });

  if (!batch) {
    throw new ApiError(404, "Batch not found");
  }

  return Order.find({
    batchId: batch._id,
    operatorEmail,
  }).sort({ createdAt: -1 });
};

export const orderService = {
  createOrder,
  getMyOrders,
  getOrdersByBatch,
};
