import dotenv from "dotenv";
dotenv.config();
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";

// Routes
import categoryRoutes from "./routes/admin-comic/category.routes.js";
import genreRoutes from "./routes/admin-comic/genre.routes.js";
import comicsRoutes from "./routes/admin-comic/comic.routes.js";
import supplierRoutes from "./routes/admin-comic/supplier.routes.js";
import userAdminRoutes from "./routes/admin-comic/user.routes.js";
import couponRoutes from "./routes/admin-comic/coupon.routes.js";
import authRoutes from "./routes/client-comic/auth.routes.js";
import userOrderRoutes from "./routes/client-comic/order.routes.js";
import { startCustomerTierCron } from "./jobs/customerTier.cron.js";
import favoriteRoutes from "./routes/client-comic/favorite.routes.js";
import reviewRoutes from "./routes/client-comic/review.routes.js";
import contactRoutes from "./routes/admin-comic/contact.routes.js";
import cartRoutes from "./routes/admin-comic/cart.routes.js";
import importRoutes from "./routes/admin-comic/import.routes.js";
import statRoutes from "./routes/admin-comic/stat.routes.js";
import adminReviewRoutes from "./routes/admin-comic/review.routes.js";
import paymentRoutes from "./routes/admin-comic/payment.routes.js";
import comicImportRoutes from "./routes/admin-comic/comic-import.routes.js";

import CreateOrderRoutes from "./routes/client-comic/order.routes.js";
import { startCartExpirationCron } from "./jobs/cartExpiration.cron.js";

// Recommend module
import recommendRoutes from "./modules/recommend/recommend.route.js";
import { warmupRecommendationProcesses } from "./modules/recommend/recommend.service.js";

const app = express();

/* ================= CORS ================= */
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5175",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:5174",
      "http://127.0.0.1:5175",
    ],
    credentials: true,
  }),
);

/* ================= Middleware ================= */
app.use(express.json());
app.use(cookieParser());

/* ================= Static ================= */
app.use("/uploads", express.static("src/public/uploads"));

/* ================= MongoDB ================= */
mongoose
  .connect("mongodb://localhost:27017/website_comics")
  .then(() => {
    console.log("MongoDB connected");
    startCustomerTierCron();
    startCartExpirationCron();
    warmupRecommendationProcesses();
  })
  .catch((err) => console.error("MongoDB error:", err));

/* ================= Routes ================= */

app.use("/api/auth", authRoutes);
app.use("/api/user/orders", userOrderRoutes);
app.use("/api/orders", CreateOrderRoutes);

app.use("/content-comics/categories", categoryRoutes);

app.use("/content-comics/genres", genreRoutes);

app.use("/content-comics/suppliers", supplierRoutes);

app.use("/content-comics/comics", comicsRoutes);

app.use("/content-comics/users", userAdminRoutes);

app.use("/content-comics/coupons", couponRoutes);

app.use("/api/favorites", favoriteRoutes);

app.use("/api/reviews", reviewRoutes);
app.use("/api/admin/reviews", adminReviewRoutes);

app.use("/api/contact", contactRoutes);

app.use("/api/cart", cartRoutes);
app.use("/content-comics/imports", importRoutes);
app.use("/api/stats", statRoutes);

app.use("/api/payment", paymentRoutes);

app.use("/api/comics", comicImportRoutes);

//Recommend
app.use("/api/recommend", recommendRoutes);

/* ================= Server ================= */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
