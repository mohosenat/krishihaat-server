import type { Request, Response } from "express";

import { aiService } from "./ai.service.js";
import catchAsync from "../../utils/catchAsync.js";
import ApiError from "../../utils/ApiError.js";

const chatWithAssistant = catchAsync(async (req: Request, res: Response) => {
  const { message } = req.body as { message?: unknown };

  if (typeof message !== "string" || !message.trim()) {
    throw new ApiError(400, "Please provide a valid message");
  }

  if (message.trim().length > 1000) {
    throw new ApiError(400, "Message cannot exceed 1000 characters");
  }

  const result = await aiService.chatWithAssistant(message.trim());

  res.status(200).json({
    success: true,
    message: "AI response generated successfully",
    data: result,
  });
});

const writeBatchDescription = catchAsync(
  async (req: Request, res: Response) => {
    const { cropName, title, district, farmName, keywords } =
      req.body as Record<string, unknown>;
    const values = [cropName, title, district, farmName, keywords];
    if (
      values.some(
        (value) =>
          typeof value !== "string" || !value.trim() || value.length > 300,
      )
    ) {
      throw new ApiError(
        400,
        "Provide valid crop, title, district, farm and operator notes.",
      );
    }
    const result = await aiService.generateBatchDescription({
      cropName: (cropName as string).trim(),
      title: (title as string).trim(),
      district: (district as string).trim(),
      farmName: (farmName as string).trim(),
      keywords: (keywords as string).trim(),
    });
    res
      .status(200)
      .json({
        success: true,
        message: "Batch description generated",
        data: result,
      });
  },
);

export const aiController = {
  chatWithAssistant,
  writeBatchDescription,
};
