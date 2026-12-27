import mongoose from "mongoose";

import Batch from "./batch.model.js";
import Crop from "../crop/crop.model.js";
import Order from "../order/order.model.js";
import Payment from "../payment/payment.model.js";
import ApiError from "../../utils/ApiError.js";

interface CreateBatchPayload {
  cropId: string;
  title: string;
  description: string;
  image: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
}

interface OperatorInfo {
  id: string;
  email: string;
  name: string;
  farmName: string;
}

export interface GetBatchesQuery {
  search?: string;
  category?: string;
  district?: string;
  availability?: "available" | "sold-out";
  sort?: "price-asc" | "price-desc" | "harvest-asc" | "newest";
  page?: number;
}

const createBatch = async (
  payload: CreateBatchPayload,
  operator: OperatorInfo,
) => {
  if (!mongoose.isValidObjectId(payload.cropId)) {
    throw new ApiError(400, "Invalid crop ID");
  }

  const crop = await Crop.findById(payload.cropId);

  if (!crop || !crop.isActive) {
    throw new ApiError(404, "Active crop not found");
  }

  const harvestDate = new Date(payload.harvestDate);

  if (Number.isNaN(harvestDate.getTime()) || harvestDate <= new Date()) {
    throw new ApiError(400, "Harvest date must be in the future");
  }

  if (!Number.isInteger(payload.totalKg) || payload.totalKg < 1) {
    throw new ApiError(400, "Total quantity must be a positive integer");
  }

  if (
    !Number.isInteger(payload.minOrderKg) ||
    payload.minOrderKg < 1 ||
    payload.minOrderKg > payload.totalKg
  ) {
    throw new ApiError(400, "Invalid minimum order quantity");
  }

  if (!Number.isFinite(payload.pricePerKg) || payload.pricePerKg <= 0) {
    throw new ApiError(400, "Price per kg must be greater than zero");
  }

  if (!Number.isFinite(payload.deliveryCharge) || payload.deliveryCharge < 0) {
    throw new ApiError(400, "Invalid delivery charge");
  }

  return Batch.create({
    cropId: crop._id,
    cropName: crop.name,
    category: crop.category,
    title: payload.title,
    description: payload.description,
    image: payload.image,
    district: payload.district,
    harvestDate,
    totalKg: payload.totalKg,
    availableKg: payload.totalKg,
    pricePerKg: payload.pricePerKg,
    minOrderKg: payload.minOrderKg,
    deliveryCharge: payload.deliveryCharge,
    operatorName: operator.name,
    operatorEmail: operator.email,
    farmName: operator.farmName,
  });
};

const getAllBatches = async (query: GetBatchesQuery) => {
  const {
    search,
    category,
    district,
    availability,
    sort = "newest",
    page = 1,
  } = query;

  const limit = 9;
  const currentPage = Math.max(1, Number(page) || 1);
  const skip = (currentPage - 1) * limit;

  const filter: Record<string, unknown> = {
    status: "open",
    harvestDate: { $gt: new Date() },
  };

  // Search by batch title or crop name
  if (search?.trim()) {
    filter.$or = [
      { title: { $regex: search.trim(), $options: "i" } },
      { cropName: { $regex: search.trim(), $options: "i" } },
    ];
  }

  if (category) filter.category = category;
  if (district) filter.district = district;

  // Availability filter
  if (availability === "available") {
    filter.availableKg = { $gt: 0 };
  } else if (availability === "sold-out") {
    filter.availableKg = 0;
  }

  // Sorting
  const sortOptions = {
    "price-asc": { pricePerKg: 1 },
    "price-desc": { pricePerKg: -1 },
    "harvest-asc": { harvestDate: 1 },
    newest: { createdAt: -1 },
  } as const;

  const sortBy = sortOptions[sort];

  const [batches, total] = await Promise.all([
    Batch.find(filter).sort(sortBy).skip(skip).limit(limit).lean(),

    Batch.countDocuments(filter),
  ]);

  return {
    batches,
    total,
    page: currentPage,
    totalPages: Math.ceil(total / limit),
  };
};

// Get category options from active crops
const getBatchCategories = async () => {
  return Crop.distinct("category", { isActive: true });
};

// Get district options from upcoming open batches
const getBatchDistricts = async () => {
  return Batch.distinct("district", {
    status: "open",
    harvestDate: { $gt: new Date() },
  });
};

const getBatchById = async (batchId: string) => {
  if (!mongoose.isValidObjectId(batchId)) {
    throw new ApiError(400, "Invalid batch ID");
  }

  const batch = await Batch.findById(batchId);

  if (!batch) {
    throw new ApiError(404, "Batch not found");
  }

  return batch;
};

const getMyBatches = async (operatorEmail: string) => {
  return Batch.find({ operatorEmail }).sort({ createdAt: -1 });
};

const updateMyBatch = async (
  batchId: string,
  operatorEmail: string,
  payload: Partial<CreateBatchPayload>,
) => {
  if (!mongoose.isValidObjectId(batchId)) {
    throw new ApiError(400, "Invalid batch ID");
  }

  const batch = await Batch.findOne({
    _id: batchId,
    operatorEmail,
  });

  if (!batch) {
    throw new ApiError(404, "Batch not found");
  }

  if (batch.status !== "open") {
    throw new ApiError(400, "Only open batches can be updated");
  }

  if (payload.cropId) {
    if (!mongoose.isValidObjectId(payload.cropId)) {
      throw new ApiError(400, "Invalid crop ID");
    }

    const crop = await Crop.findById(payload.cropId);

    if (!crop || !crop.isActive) {
      throw new ApiError(404, "Active crop not found");
    }

    batch.cropId = crop._id;
    batch.cropName = crop.name;
    batch.category = crop.category;
  }

  if (payload.totalKg !== undefined) {
    const soldKg = batch.totalKg - batch.availableKg;

    if (
      !Number.isInteger(payload.totalKg) ||
      payload.totalKg < 1 ||
      payload.totalKg < soldKg
    ) {
      throw new ApiError(
        400,
        "Total quantity cannot be less than already sold quantity",
      );
    }

    batch.totalKg = payload.totalKg;
    batch.availableKg = payload.totalKg - soldKg;
  }

  if (payload.harvestDate !== undefined) {
    const harvestDate = new Date(payload.harvestDate);

    if (Number.isNaN(harvestDate.getTime()) || harvestDate <= new Date()) {
      throw new ApiError(400, "Harvest date must be in the future");
    }

    batch.harvestDate = harvestDate;
  }

  if (payload.title !== undefined) batch.title = payload.title;
  if (payload.description !== undefined)
    batch.description = payload.description;
  if (payload.image !== undefined) batch.image = payload.image;
  if (payload.district !== undefined) batch.district = payload.district;
  if (payload.pricePerKg !== undefined) batch.pricePerKg = payload.pricePerKg;
  if (payload.minOrderKg !== undefined) batch.minOrderKg = payload.minOrderKg;
  if (payload.deliveryCharge !== undefined) {
    batch.deliveryCharge = payload.deliveryCharge;
  }

  if (
    !Number.isInteger(batch.minOrderKg) ||
    batch.minOrderKg < 1 ||
    batch.minOrderKg > batch.totalKg
  ) {
    throw new ApiError(400, "Invalid minimum order quantity");
  }

  if (batch.pricePerKg <= 0 || !Number.isFinite(batch.pricePerKg)) {
    throw new ApiError(400, "Invalid price per kg");
  }

  if (batch.deliveryCharge < 0 || !Number.isFinite(batch.deliveryCharge)) {
    throw new ApiError(400, "Invalid delivery charge");
  }

  return batch.save();
};

const getMyStats = async (operatorEmail: string) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const paymentMatch = {
    operatorEmail,
    status: "VALID",
  };

  const [
    totalBatches,
    openBatches,
    soldResult,
    revenueResult,
    monthlyRevenue,
    revenueByCategory,
  ] = await Promise.all([
    Batch.countDocuments({ operatorEmail }),

    Batch.countDocuments({
      operatorEmail,
      status: "open",
    }),

    Order.aggregate([
      {
        $match: {
          operatorEmail,
          paymentStatus: "paid",
          status: { $in: ["confirmed", "dispatched", "delivered"] },
        },
      },
      {
        $group: {
          _id: null,
          totalKgSold: { $sum: "$quantityKg" },
        },
      },
    ]),

    Payment.aggregate([
      { $match: paymentMatch },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$amount" },
        },
      },
    ]),

    Payment.aggregate([
      {
        $match: {
          ...paymentMatch,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$createdAt",
              timezone: "Asia/Dhaka",
            },
          },
          revenue: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          month: "$_id",
          revenue: 1,
        },
      },
    ]),

    Payment.aggregate([
      { $match: paymentMatch },
      {
        $lookup: {
          from: Batch.collection.name,
          localField: "batchId",
          foreignField: "_id",
          as: "batch",
        },
      },
      {
        $unwind: {
          path: "$batch",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: { $ifNull: ["$batch.category", "Other"] },
          revenue: { $sum: "$amount" },
        },
      },
      { $sort: { revenue: -1 } },
      {
        $project: {
          _id: 0,
          category: "$_id",
          revenue: 1,
        },
      },
    ]),
  ]);

  return {
    totalBatches,
    openBatches,
    totalKgSold: soldResult[0]?.totalKgSold ?? 0,
    totalRevenue: revenueResult[0]?.totalRevenue ?? 0,
    monthlyRevenue,
    revenueByCategory,
  };
};

const deleteMyBatch = async (batchId: string, operatorEmail: string) => {
  if (!mongoose.isValidObjectId(batchId)) {
    throw new ApiError(400, "Invalid batch ID");
  }

  const batch = await Batch.findOne({ _id: batchId, operatorEmail });
  if (!batch) throw new ApiError(404, "Batch not found");
  if (batch.status !== "open") {
    throw new ApiError(400, "Only open batches can be deleted");
  }

  const blockingOrder = await Order.findOne({
    batchId: batch._id,
    status: { $in: ["confirmed", "dispatched", "delivered"] },
  });

  if (blockingOrder) {
    throw new ApiError(
      400,
      "This batch has confirmed orders and cannot be deleted",
    );
  }

  await Batch.deleteOne({ _id: batch._id, operatorEmail });
  return { deleted: true };
};

type OperatorBatchStatus = "dispatched" | "delivered" | "cancelled";

const updateMyBatchStatus = async (
  batchId: string,
  operatorEmail: string,
  nextStatus: OperatorBatchStatus,
) => {
  if (!mongoose.isValidObjectId(batchId)) {
    throw new ApiError(400, "Invalid batch ID");
  }

  const batch = await Batch.findOne({ _id: batchId, operatorEmail });
  if (!batch) throw new ApiError(404, "Batch not found");

  if (nextStatus === "dispatched") {
    if (batch.status !== "open") {
      throw new ApiError(400, "Only open batches can be dispatched");
    }
    batch.status = "dispatched";
    await batch.save();
    await Order.updateMany(
      { batchId: batch._id, operatorEmail, status: "confirmed" },
      { $set: { status: "dispatched" } },
    );
  } else if (nextStatus === "delivered") {
    if (batch.status !== "dispatched") {
      throw new ApiError(
        400,
        "Only dispatched batches can be marked delivered",
      );
    }
    batch.status = "delivered";
    await batch.save();
    await Order.updateMany(
      { batchId: batch._id, operatorEmail, status: "dispatched" },
      { $set: { status: "delivered" } },
    );
  } else if (nextStatus === "cancelled") {
    if (batch.status !== "open") {
      throw new ApiError(400, "Only open batches can be cancelled");
    }
    batch.status = "cancelled";
    await batch.save();
    await Order.updateMany(
      { batchId: batch._id, operatorEmail, status: "confirmed" },
      {
        $set: {
          status: "cancelled",
          paymentStatus: "refund_pending",
        },
      },
    );
  } else {
    throw new ApiError(400, "Unsupported batch status");
  }

  return batch;
};

export const batchService = {
  createBatch,
  getAllBatches,
  getBatchCategories,
  getBatchDistricts,
  getBatchById,
  getMyBatches,
  updateMyBatch,
  getMyStats,
  deleteMyBatch,
  updateMyBatchStatus,
};
