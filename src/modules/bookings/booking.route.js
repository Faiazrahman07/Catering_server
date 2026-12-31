import express from "express";
import {
  createBookingController,
  getAllBookingsController,
  getBookingByIdController,
  updateBookingStatusController,
  getMyBookingsController,
  getManagerBookingsController,
  cancelBookingController,
  getManagerAnalyticsOverviewController,
  getManagerMonthlyRevenueController,
  getManagerBookingStatusDistributionController,
  getManagerPopularPackagesController,
  getManagerAwaitingPaymentsController,
} from "./booking.controller.js";

import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();


router.post(
  "/",
  authenticateUser,
  authorizeRoles("Customer"),
  createBookingController
);


router.get(
  "/my-bookings",
  authenticateUser,
  authorizeRoles("Customer"),
  getMyBookingsController
);

router.get(
  "/manager-bookings",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerBookingsController
);

router.get(
  "/manager-analytics",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerAnalyticsOverviewController
);

router.get(
  "/manager-analytics/monthly-revenue",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerMonthlyRevenueController
);

router.get(
  "/manager-analytics/booking-status",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerBookingStatusDistributionController
);

router.get(
  "/manager-analytics/popular-packages",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerPopularPackagesController
);

router.get(
  "/manager-analytics/awaiting-payments",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerAwaitingPaymentsController
);


router.get(
  "/",
  authenticateUser,
  authorizeRoles("Admin"),
  getAllBookingsController
);

router.patch(
  "/:id/status",
  authenticateUser,
  authorizeRoles("CateringManager"),
  updateBookingStatusController
);

router.get(
  "/:id",
  authenticateUser,
  getBookingByIdController
);


router.patch(
  "/:id/cancel",
  authenticateUser,
  authorizeRoles("Customer"),
  cancelBookingController
);
export default router;