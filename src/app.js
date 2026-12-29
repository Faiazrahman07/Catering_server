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
const app = express();
app.use("/api/packages", packageRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/bookings",  bookingRoutes);
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use("/api/admin", adminRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/payments", paymentRoutes);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.get("/", (req, res) => {
  res.send("CaterPro Server is Running!");
});

export default app;