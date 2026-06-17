import mongoose from "mongoose";
import { syncAllUsersTiers } from "./src/services/customerTier.service.js";
import dotenv from "dotenv";

dotenv.config();

const connectDB = async () => {
  try {
    await mongoose.connect("mongodb://localhost:27017/website_comics");
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  }
};

const runSync = async () => {
  await connectDB();
  console.log("Đang đồng bộ tier cho tất cả user...");
  try {
    await syncAllUsersTiers();
    console.log("Hoàn tất.");
  } catch (err) {
    console.error("Lỗi:", err);
  } finally {
    mongoose.connection.close();
  }
};

runSync();
