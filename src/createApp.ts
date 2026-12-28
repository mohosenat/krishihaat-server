import express from "express";
import cors from "cors";
import helmet from "helmet";
import type { HelmetOptions } from "helmet";
import { toNodeHandler } from "better-auth/node";

import { env } from "./config/env.js";
import type { createAuth } from "./config/auth.js";

import notFound from "./middlewares/notFound.js";
import errorHandler from "./middlewares/errorHandler.js";

import routes from "./routes/index.js";

const createApp = (auth: ReturnType<typeof createAuth>) => {
  const app = express();

  const helmetMiddleware = helmet as unknown as (
    options?: Readonly<HelmetOptions>,
  ) => express.RequestHandler;

  app.use(helmetMiddleware());

  app.use(
    cors({
      origin: env.CLIENT_URLS,
      credentials: true,
    }),
  );

  // Better Auth must come before body parsers
  app.all("/api/auth/*splat", toNodeHandler(auth));

  // Stripe webhook must receive raw body
  app.use("/api/payments/webhook", express.raw({ type: "application/json" }));

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "KrishiHaat server is running",
    });
  });

  app.use("/api", routes);

  // 404 Not Found Middleware
  app.use(notFound);

  // Global Error Handler
  app.use(errorHandler);

  return app;
};

export default createApp;
