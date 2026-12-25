import type { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync.js";
import ApiError from "../../utils/ApiError.js";
import { adminService } from "./admin.service.js";

const getOverview = catchAsync(async (_req: Request, res: Response) => {
  const data = await adminService.getOverview();
  res
    .status(200)
    .json({ success: true, message: "Admin overview retrieved", data });
});

const getUsers = catchAsync(async (req: Request, res: Response) => {
  const role = typeof req.query.role === "string" ? req.query.role : "all";
  const data = await adminService.getUsers(role);
  res.status(200).json({ success: true, message: "Users retrieved", data });
});

const setOperatorVerification = catchAsync(
  async (req: Request, res: Response) => {
    const id = req.params.id;
    const isVerified = req.body?.isVerified;
    if (typeof id !== "string" || !id)
      throw new ApiError(400, "Valid user ID is required");
    if (typeof isVerified !== "boolean")
      throw new ApiError(400, "isVerified must be a boolean");
    const data = await adminService.setOperatorVerification(id, isVerified);
    res.status(200).json({
      success: true,
      message: isVerified
        ? "Operator verified successfully"
        : "Operator verification revoked",
      data,
    });
  },
);

const getBatches = catchAsync(async (req: Request, res: Response) => {
  const status =
    typeof req.query.status === "string" ? req.query.status : "all";
  const data = await adminService.getBatches(status);
  res
    .status(200)
    .json({ success: true, message: "All batches retrieved", data });
});

const getTransactions = catchAsync(async (req: Request, res: Response) => {
  const status =
    typeof req.query.status === "string" ? req.query.status : "all";
  const data = await adminService.getTransactions(status);
  res
    .status(200)
    .json({ success: true, message: "Transactions retrieved", data });
});

export const adminController = {
  getOverview,
  getUsers,
  setOperatorVerification,
  getBatches,
  getTransactions,
};
