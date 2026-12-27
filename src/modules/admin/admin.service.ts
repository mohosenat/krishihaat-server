import { ObjectId } from "mongodb";

import { authDb } from "../../config/db.js";
import ApiError from "../../utils/ApiError.js";

import Batch from "../batch/batch.model.js";
import Payment from "../payment/payment.model.js";
import Order from "../order/order.model.js";

interface UserRecord {
  _id: ObjectId;
  name?: string;
  email?: string;
  image?: string;
  role?: "user" | "operator" | "admin";
  district?: string;
  isVerified?: boolean;
  createdAt?: Date;
  phone?: string;
  farmName?: string;
}

const users = authDb.collection<UserRecord>("users");

// Convert string user ID to MongoDB ObjectId
const getObjectId = (id: string): ObjectId => {
  if (!ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid user ID");
  }

  return new ObjectId(id);
};

// Admin overview
const getOverview = async () => {
  const orderStatuses = [
    "pending",
    "confirmed",
    "dispatched",
    "delivered",
    "failed",
    "cancelled",
  ] as const;

  const batchStatuses = [
    "open",
    "dispatched",
    "delivered",
    "cancelled",
  ] as const;

  const [
    totalUsers,
    totalOperators,
    waitingForVerification,
    totalBatches,
    revenueRows,
    revenueByCategory,
    orderStatusRows,
    batchStatusRows,
    monthlyRevenue,
    topFarmersByRevenue,
  ] = await Promise.all([
    users.countDocuments({}),

    users.countDocuments({ role: "operator" }),

    users.countDocuments({
      role: "operator",
      isVerified: { $ne: true },
    }),

    Batch.countDocuments({}),

    // Total valid revenue
    Payment.aggregate([
      { $match: { status: "VALID" } },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]),

    // Revenue by crop category
    Payment.aggregate([
      { $match: { status: "VALID" } },
      {
        $lookup: {
          from: "batches",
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
      {
        $project: {
          _id: 0,
          category: "$_id",
          revenue: 1,
        },
      },
      { $sort: { revenue: -1 } },
    ]),

    // Orders by status
    Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),

    // Batches by status
    Batch.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),

    // Monthly valid revenue
    Payment.aggregate([
      {
        $match: {
          status: "VALID",
          createdAt: { $type: "date" },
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
      {
        $project: {
          _id: 0,
          month: "$_id",
          revenue: 1,
        },
      },
      { $sort: { month: 1 } },
    ]),

    // Top farmers by valid payment revenue
    Payment.aggregate([
      { $match: { status: "VALID" } },
      {
        $group: {
          _id: "$operatorEmail",
          revenue: { $sum: "$amount" },
          validPayments: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "email",
          as: "operator",
        },
      },
      {
        $unwind: {
          path: "$operator",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          operatorEmail: "$_id",
          operatorName: {
            $ifNull: [
              "$operator.farmName",
              {
                $ifNull: ["$operator.name", "$_id"],
              },
            ],
          },
          revenue: 1,
          validPayments: 1,
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ]),
  ]);

  return {
    totalUsers,
    totalOperators,
    waitingForVerification,
    totalBatches,
    totalRevenue: revenueRows[0]?.total ?? 0,

    revenueByCategory,

    ordersByStatus: orderStatuses.map((status) => ({
      status,
      count: orderStatusRows.find((item) => item._id === status)?.count ?? 0,
    })),

    batchesByStatus: batchStatuses.map((status) => ({
      status,
      count: batchStatusRows.find((item) => item._id === status)?.count ?? 0,
    })),

    monthlyRevenue,
    topFarmersByRevenue,
  };
};
// Get all users
const getUsers = async (role?: string) => {
  const filter: Record<string, unknown> = {};

  if (role && role !== "all") {
    if (!["user", "operator", "admin"].includes(role)) {
      throw new ApiError(400, "Invalid role filter");
    }

    filter.role = role;
  }

  return users
    .find(filter, {
      projection: {
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        district: 1,
        isVerified: 1,
        createdAt: 1,
      },
    })
    .sort({ createdAt: -1 })
    .toArray();
};

// Set operator verification status
const setOperatorVerification = async (id: string, isVerified: boolean) => {
  const objectId = getObjectId(id);

  const result = await users.updateOne(
    {
      _id: objectId,
      role: "operator",
    },
    {
      $set: {
        isVerified,
        updatedAt: new Date(),
      },
    },
  );

  if (!result.matchedCount) {
    throw new ApiError(404, "Operator account not found");
  }

  return users.findOne(
    { _id: objectId },
    {
      projection: {
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        district: 1,
        isVerified: 1,
        createdAt: 1,
      },
    },
  );
};

// Get all batches
const getBatches = async (status?: string) => {
  const filter: Record<string, unknown> = {};

  if (status && status !== "all") {
    if (!["open", "dispatched", "delivered", "cancelled"].includes(status)) {
      throw new ApiError(400, "Invalid batch status filter");
    }

    filter.status = status;
  }

  const batches = await Batch.find(filter).sort({ createdAt: -1 }).lean();

  return batches.map((batch) => ({
    ...batch,
    soldKg: Math.max(0, batch.totalKg - batch.availableKg),
  }));
};

// Get all transactions
const getTransactions = async (status?: string) => {
  const filter: Record<string, unknown> = {};

  if (status && status !== "all") {
    if (!["VALID", "FAILED", "CANCELLED"].includes(status)) {
      throw new ApiError(400, "Invalid payment status filter");
    }

    filter.status = status;
  }

  const [payments, revenueRows] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).lean(),

    Payment.aggregate([
      { $match: { status: "VALID" } },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  return {
    payments,
    totalValidRevenue: revenueRows[0]?.total ?? 0,
  };
};

export const adminService = {
  getOverview,
  getUsers,
  setOperatorVerification,
  getBatches,
  getTransactions,
};
