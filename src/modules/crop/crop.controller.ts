import type { Request, Response } from "express";
import { cropService } from "./crop.service.js";
import catchAsync from "../../utils/catchAsync.js";

const createCrop = catchAsync(async (req: Request, res: Response) => {
  const result = await cropService.createCrop(req.body);

  res.status(201).json({
    success: true,
    message: "Crop created successfully",
    data: result,
  });
});

const getAllCrops = catchAsync(async (_req: Request, res: Response) => {
  const result = await cropService.getAllCrops();

  res.status(200).json({
    success: true,
    message: "Crops retrieved successfully",
    data: result,
  });
});

const getActiveCrops = catchAsync(async (_req: Request, res: Response) => {
  const result = await cropService.getActiveCrops();

  res.status(200).json({
    success: true,
    message: "Active crops retrieved successfully",
    data: result,
  });
});

const updateCrop = catchAsync(async (req: Request, res: Response) => {
  const result = await cropService.updateCrop(
    req.params.id as string,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Crop updated successfully",
    data: result,
  });
});

const deleteCrop = catchAsync(async (req: Request, res: Response) => {
  await cropService.deleteCrop(req.params.id as string);

  res.status(200).json({
    success: true,
    message: "Crop deactivated successfully",
  });
});

export const cropController = {
  createCrop,
  getAllCrops,
  getActiveCrops,
  updateCrop,
  deleteCrop,
};
