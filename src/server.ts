import express from "express";
import connectDB from "./config/db.js";
import { createAuth } from "./config/auth.js";
import createApp from "./createApp.js";
import { env } from "./config/env.js";

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    const auth = createAuth();
    const app = createApp(auth);

    app.listen(env.PORT, () => {
      console.log(`KrishiHaat server running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
