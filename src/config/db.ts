import mongoose from "mongoose";
import { MongoClient } from "mongodb";
import { env } from "./env.js";

export const authClient = new MongoClient(env.MONGODB_URI);
export const authDb = authClient.db();

const connectDB = async (): Promise<void> => {
  try {
    await Promise.all([
      mongoose.connect(env.MONGODB_URI),
      authClient.connect(),
    ]);

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
  }
};

export default connectDB;
