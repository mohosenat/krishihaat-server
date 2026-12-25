import type { UserRole } from "../constants/roles.js";

declare global {
  namespace Express {
    interface Request {
      authUser?: {
        id: string;
        email: string;
        name: string;
        role: UserRole;
        isVerified: boolean;
        farmName: string | undefined;
      };
    }
  }
}

export {};
