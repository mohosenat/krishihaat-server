import type { Request, Response, NextFunction } from "express";

import { USER_ROLES } from "../constants/roles.js";
import ApiError from "../utils/ApiError.js";

const verifyOperator = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (!req.authUser) {
    return next(new ApiError(401, "Authentication required"));
  }

  if (req.authUser.role !== USER_ROLES.OPERATOR) {
    return next(
      new ApiError(403, "Access denied. Operator permission required"),
    );
  }

  if (!req.authUser.isVerified) {
    return next(new ApiError(403, "Your operator account is not verified yet"));
  }

  next();
};

export default verifyOperator;
