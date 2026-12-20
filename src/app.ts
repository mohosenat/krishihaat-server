import express from "express";
import cors from "cors";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";

import { env } from "./config/env.js";
import type { createAuth } from "./config/auth.js";

const createApp = (auth: ReturnType<typeof createAuth>) => {
  const app = express();

  app.use(helmet());

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );

  // Better Auth must come before body parsers
  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "KrishiHaat server is running",
    });
  });

  return app;
};

export default createApp;
