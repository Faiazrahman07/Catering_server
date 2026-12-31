import express from "express";
import cors from "cors";
import packageRoutes from "./modules/package/package.route.js";
import categoryRoutes from "./modules/category/category.route.js";
import bookingRoutes from "./modules/bookings/booking.route.js";
import reviewRoutes from "./modules/review/review.route.js";
import paymentRoutes from "./modules/payment/payment.route.js";
import { toNodeHandler } from "better-auth/node";
import { getAuth } from "./modules/auth/auth.config.js";
import adminRoutes from "./modules/admin/admin.route.js";
import aiRoutes from "./modules/ai/ai.route.js";
import notificationRoutes from "./modules/notification/notification.route.js";
import { ensureMongoConnection } from "./config/db.js";

const app = express();

const normalizeOrigin = (value) =>
  typeof value === "string" ? value.trim().replace(/\/+$/, "") : "";

const allowedOrigins = Array.from(
  new Set(
    [
      process.env.FRONTEND_URL,
      process.env.CLIENT_URL,
      "https://catering-client.vercel.app",
      "http://localhost:3000",
    ]
      .map(normalizeOrigin)
      .filter(Boolean)
  )
);

app.use(
  cors({
    origin: allowedOrigins,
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

app.use("/api", async (req, res, next) => {
  try {
    await ensureMongoConnection();
    next();
  } catch {
    const error = new Error("Database connection unavailable");
    error.name = "MongoConnectionError";
    next(error);
  }
});

app.use("/api/packages", packageRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/bookings", bookingRoutes);

let authNodeHandler = null;

app.all("/api/auth/*splat", async (req, res, next) => {
  try {
    if (!authNodeHandler) {
      const auth = await getAuth();
      authNodeHandler = toNodeHandler(auth);
    }

    return await authNodeHandler(req, res);
  } catch (error) {
    next(error);
  }
});

app.use("/api/admin", adminRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/notifications", notificationRoutes);


app.get("/", (req, res) => {
  res.send("CaterPro Server is Running!");
});

app.use("/api", (req, res) => {
  res.status(404).send({
    success: false,
    message: "API endpoint not found!",
  });
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const isBadRequest =
    err?.type === "entity.parse.failed" ||
    err instanceof SyntaxError ||
    err?.status === 400;

  if (isBadRequest) {
    return res.status(400).send({
      success: false,
      message: "Invalid request data. Please check the submitted information.",
    });
  }

  console.error("Unhandled server error:", err);

  return res.status(500).send({
    success: false,
    message: "Something went wrong on the server. Please try again later.",
  });
});

export default app;