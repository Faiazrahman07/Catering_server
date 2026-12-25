import express from "express";

import {
  createBookingController,
  getAllBookingsController,
  getBookingByIdController,
  updateBookingStatusController
} from "./booking.controller.js";

const router = express.Router();

router.post("/", createBookingController);

router.get("/", getAllBookingsController);

router.get("/:id", getBookingByIdController);



router.patch("/:id/status", updateBookingStatusController);
export default router;