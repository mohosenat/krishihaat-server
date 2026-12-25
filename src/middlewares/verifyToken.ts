import type { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { env } from "../config/env.js";
import { USER_ROLES, type UserRole } from "../constants/roles.js";
import ApiError from "../utils/ApiError.js";

const JWKS = createRemoteJWKSet(
  new URL(`${env.BETTER_AUTH_URL}/api/auth/jwks`),
);

const verifyToken = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication token is required");
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      throw new ApiError(401, "Invalid authentication token");
    }

    const { payload } = await jwtVerify(token, JWKS, {
      issuer: env.BETTER_AUTH_URL,
      audience: env.BETTER_AUTH_URL,
    });

    const { sub, email, name, role, isVerified, farmName } = payload;

    const validRoles = Object.values(USER_ROLES);

    if (
      typeof sub !== "string" ||
      typeof email !== "string" ||
      typeof name !== "string" ||
      typeof role !== "string" ||
      !validRoles.includes(role as UserRole) ||
      typeof isVerified !== "boolean" ||
      (farmName !== undefined && typeof farmName !== "string")
    ) {
      throw new ApiError(401, "Invalid authentication token");
    }

    req.authUser = {
      id: sub,
      email,
      name,
      role: role as UserRole,
      isVerified,
      farmName: typeof farmName === "string" ? farmName : undefined,
    };

    next();
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
      return;
    }

    next(new ApiError(401, "Invalid or expired authentication token"));
  }
};

export default verifyToken;
