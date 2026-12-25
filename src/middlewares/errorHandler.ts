import type { Request, Response, NextFunction } from "express";
import ApiError from "../utils/ApiError.js";

const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  let statusCode = 500;
  let message = "Internal Server Error";

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    message = error.message;
  }

  console.error(error);

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorHandler;
