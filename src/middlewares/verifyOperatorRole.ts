import type { Request, Response, NextFunction } from "express";

import { USER_ROLES } from "../constants/roles.js";
import ApiError from "../utils/ApiError.js";

const verifyOperatorRole = (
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

  next();
};

export default verifyOperatorRole;
