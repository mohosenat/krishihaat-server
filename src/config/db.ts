import mongoose from "mongoose";
import { MongoClient } from "mongodb";
import { env } from "./env.js";

export const authClient = new MongoClient(env.MONGODB_URI);
export const authDb = authClient.db();

const connectDB = async (): Promise<void> => {
  console.log("[DB] Starting database connections...");

  const mongooseConnection = mongoose
    .connect(env.MONGODB_URI)
    .then(() => console.log("[DB] Mongoose connected successfully"))
    .catch((error) => {
      console.error("[DB] Mongoose connection failed:", error);
      throw error;
    });

  const mongoClientConnection = authClient
    .connect()
    .then(() => console.log("[DB] MongoClient connected successfully"))
    .catch((error) => {
      console.error("[DB] MongoClient connection failed:", error);
      throw error;
    });

  try {
    await Promise.all([mongooseConnection, mongoClientConnection]);
    console.log("[DB] Both database connections completed.");
  } catch (error) {
    console.error("[DB] Database startup failed:", error);
    throw error;
  }
};
export default connectDB;
