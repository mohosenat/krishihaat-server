import type { Request, Response, NextFunction } from "express";

import { USER_ROLES } from "../constants/roles.js";
import ApiError from "../utils/ApiError.js";

const verifyAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (!req.authUser) {
    return next(new ApiError(401, "Authentication required"));
  }

  if (req.authUser.role !== USER_ROLES.ADMIN) {
    return next(new ApiError(403, "Access denied. Admin permission required"));
  }

  next();
};

export default verifyAdmin;
