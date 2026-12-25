import type { Request, Response } from "express";
import { userService } from "./user.service.js";
import catchAsync from "../../utils/catchAsync.js";
import ApiError from "../../utils/ApiError.js";

// Get my profile
const getMyProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.authUser?.id;

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }

  const result = await userService.getMyProfile(userId);

  res.status(200).json({
    success: true,
    message: "Profile retrieved successfully",
    data: result,
  });
});

// Update my profile
const updateMyProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.authUser?.id;

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }

  const result = await userService.updateMyProfile(userId, req.body);

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: result,
  });
});

const requestOperator = catchAsync(async (req: Request, res: Response) => {
  const userId = req.authUser?.id;
  const farmName = req.body?.farmName;

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }
  if (typeof farmName !== "string") {
    throw new ApiError(400, "Farm name is required");
  }

  const result = await userService.requestOperator(userId, farmName);
  res.status(200).json({
    success: true,
    message: "Operator application submitted. Admin verification is pending.",
    data: result,
  });
});

const setOperatorVerification = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.params.id;
    const isVerified = req.body?.isVerified;

    if (!userId || Array.isArray(userId)) {
      throw new ApiError(400, "Valid operator ID is required");
    }
    if (typeof isVerified !== "boolean") {
      throw new ApiError(400, "isVerified must be a boolean");
    }

    const result = await userService.setOperatorVerification(
      userId,
      isVerified,
    );
    res.status(200).json({
      success: true,
      message: isVerified
        ? "Operator verified successfully"
        : "Operator verification revoked",
      data: result,
    });
  },
);

export const userController = {
  getMyProfile,
  updateMyProfile,
  requestOperator,
  setOperatorVerification,
};
