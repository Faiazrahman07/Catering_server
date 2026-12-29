import express from "express";
import {
  createBookingController,
  getAllBookingsController,
  getBookingByIdController,
  updateBookingStatusController,
    getMyBookingsController,
    getManagerBookingsController,
} from "./booking.controller.js";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();

router.post("/", authenticateUser, authorizeRoles('customer'),createBookingController);
router.get(
  "/my-bookings",
  authenticateUser,
  authorizeRoles("Customer"),
  getMyBookingsController
);
router.get(
  "/",
  authenticateUser,
  authorizeRoles("Admin"),
  getAllBookingsController
);

router.get("/:id", getBookingByIdController);


router.patch(
  "/:id/status",
  authenticateUser,
  authorizeRoles("CateringManager"),
  updateBookingStatusController
);
router.get(
  "/manager-bookings",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerBookingsController
);
export default router;