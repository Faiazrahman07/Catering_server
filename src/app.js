import express from "express";
import cors from "cors";

import packageRoutes from "./modules/package/package.route.js";
import categoryRoutes from "./modules/category/category.route.js";
import bookingRoutes from "./modules/bookings/booking.route.js";
import reviewRoutes from "./modules/review/review.route.js";
import paymentRoutes from "./modules/payment/payment.route.js";

import { toNodeHandler } from "better-auth/node";
import { auth } from "./modules/auth/auth.config.js";

import adminRoutes from "./modules/admin/admin.route.js";
import aiRoutes from "./modules/ai/ai.route.js";

const app = express();


app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);


app.use(
  "/api/payments/webhook",
  express.raw({ type: "application/json" })
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use("/api/packages", packageRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/bookings", bookingRoutes);

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use("/api/admin", adminRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/ai", aiRoutes);


app.get("/", (req, res) => {
  res.send("CaterPro Server is Running!");
});

export default app;