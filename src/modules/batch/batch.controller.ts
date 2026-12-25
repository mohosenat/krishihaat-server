import type { Request, Response } from "express";

import { batchService } from "./batch.service.js";
import catchAsync from "../../utils/catchAsync.js";
import ApiError from "../../utils/ApiError.js";

import type { GetBatchesQuery } from "./batch.service.js";

const createBatch = catchAsync(async (req: Request, res: Response) => {
  const operator = req.authUser;

  if (!operator) {
    throw new ApiError(401, "Authentication required");
  }

  const batch = await batchService.createBatch(req.body, {
    id: operator.id,
    email: operator.email,
    name: operator.name,
    farmName: operator.farmName ?? "",
  });

  res.status(201).json({
    success: true,
    message: "Batch created successfully",
    data: batch,
  });
});

const getAllBatches = catchAsync(async (req: Request, res: Response) => {
  const sortValue = req.query.sort;

  const sort: GetBatchesQuery["sort"] =
    sortValue === "price-asc" ||
    sortValue === "price-desc" ||
    sortValue === "harvest-asc" ||
    sortValue === "newest"
      ? sortValue
      : undefined;

  const availabilityValue = req.query.availability;

  const availability: GetBatchesQuery["availability"] =
    availabilityValue === "available" || availabilityValue === "sold-out"
      ? availabilityValue
      : undefined;

  const query: GetBatchesQuery = {
    ...(typeof req.query.search === "string" && {
      search: req.query.search,
    }),
    ...(typeof req.query.category === "string" && {
      category: req.query.category,
    }),
    ...(typeof req.query.district === "string" && {
      district: req.query.district,
    }),
    ...(availability !== undefined && { availability }),
    ...(sort !== undefined && { sort }),
    ...(typeof req.query.page === "string" && {
      page: Number(req.query.page),
    }),
  };

  const result = await batchService.getAllBatches(query);

  res.status(200).json({
    success: true,
    message: "Batches retrieved successfully",
    data: result,
  });
});

const getBatchCategories = catchAsync(async (_req: Request, res: Response) => {
  const categories = await batchService.getBatchCategories();

  res.status(200).json({
    success: true,
    message: "Batch categories retrieved successfully",
    data: categories,
  });
});

const getBatchDistricts = catchAsync(async (_req: Request, res: Response) => {
  const districts = await batchService.getBatchDistricts();

  res.status(200).json({
    success: true,
    message: "Batch districts retrieved successfully",
    data: districts,
  });
});

const getBatchById = catchAsync(async (req: Request, res: Response) => {
  const batchId = req.params.id;

  if (!batchId || Array.isArray(batchId)) {
    throw new ApiError(400, "Valid batch ID is required");
  }

  const batch = await batchService.getBatchById(batchId);

  res.status(200).json({
    success: true,
    message: "Batch retrieved successfully",
    data: batch,
  });
});

const getMyBatches = catchAsync(async (req: Request, res: Response) => {
  const operator = req.authUser;

  if (!operator) {
    throw new ApiError(401, "Authentication required");
  }

  const batches = await batchService.getMyBatches(operator.email);

  res.status(200).json({
    success: true,
    message: "Your batches retrieved successfully",
    data: batches,
  });
});

const updateMyBatch = catchAsync(async (req: Request, res: Response) => {
  const operator = req.authUser;
  const batchId = req.params.id;

  if (!operator) {
    throw new ApiError(401, "Authentication required");
  }

  if (!batchId || Array.isArray(batchId)) {
    throw new ApiError(400, "Valid batch ID is required");
  }

  const batch = await batchService.updateMyBatch(
    batchId,
    operator.email,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Batch updated successfully",
    data: batch,
  });
});

const getMyStats = catchAsync(async (req: Request, res: Response) => {
  const operator = req.authUser;
  if (!operator) throw new ApiError(401, "Authentication required");

  const stats = await batchService.getMyStats(operator.email);
  res.status(200).json({
    success: true,
    message: "Operator statistics retrieved successfully",
    data: stats,
  });
});

const deleteMyBatch = catchAsync(async (req: Request, res: Response) => {
  const operator = req.authUser;
  const batchId = req.params.id;
  if (!operator) throw new ApiError(401, "Authentication required");
  if (!batchId || Array.isArray(batchId)) {
    throw new ApiError(400, "Valid batch ID is required");
  }

  await batchService.deleteMyBatch(batchId, operator.email);
  res.status(200).json({
    success: true,
    message: "Batch deleted successfully",
  });
});

const updateMyBatchStatus = catchAsync(async (req: Request, res: Response) => {
  const operator = req.authUser;
  const batchId = req.params.id;
  const status = req.body?.status;

  if (!operator) throw new ApiError(401, "Authentication required");
  if (!batchId || Array.isArray(batchId)) {
    throw new ApiError(400, "Valid batch ID is required");
  }
  if (!["dispatched", "delivered", "cancelled"].includes(status)) {
    throw new ApiError(400, "Invalid batch status");
  }

  const batch = await batchService.updateMyBatchStatus(
    batchId,
    operator.email,
    status,
  );
  res.status(200).json({
    success: true,
    message: `Batch marked ${status} successfully`,
    data: batch,
  });
});

export const batchController = {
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
