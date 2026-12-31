import {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBookingStatus,
  getMyBookings,
  getManagerBookings,
  cancelBooking,
  getManagerAnalyticsOverview,
  getManagerMonthlyRevenue,
  getManagerBookingStatusDistribution,
  getManagerPopularPackages,
  getManagerAwaitingPayments,
} from "./booking.service.js";
import { handleControllerError } from "../../utils/http.js";

export const createBookingController = async (req, res) => {
  try {
    const {
      packageId,
      eventDate,
      eventLocation,
      guestCount,
      specialRequirements,
    } = req.body || {};

    const bookingData = {
      packageId,
      eventDate,
      eventLocation,
      guestCount,
      specialRequirements,
      customerId: req.user.id,
    };

    const result = await createBooking(bookingData);

    return res.status(201).send({
      success: true,
      message: "Booking created successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to create your booking right now. Please try again."
    );
  }
};

export const getAllBookingsController = async (req, res) => {
  try {
    const result = await getAllBookings();

    return res.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load bookings right now. Please try again."
    );
  }
};

// Get Single Booking
export const getBookingByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await getBookingById(id);

    if (!booking) {
      return res.status(404).send({
        success: false,
        message: "Booking not found!",
      });
    }

    // Admin can view all bookings
    // Customer can view only their own booking
    if (req.user.role !== "Admin" && booking.customerId !== req.user.id) {
      return res.status(403).send({
        success: false,
        message: "You cannot access this booking!",
      });
    }

    return res.status(200).send({
      success: true,
      data: booking,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load this booking right now. Please try again."
    );
  }
};

export const updateBookingStatusController = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    const result = await updateBookingStatus(id, status, req.user.id);

    return res.status(200).send({
      success: true,
      message: "Booking status updated successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to update booking status right now. Please try again."
    );
  }
};

export const getMyBookingsController = async (req, res) => {
  try {
    const customerId = req.user.id;

    const result = await getMyBookings(customerId);

    return res.status(200).send({
      success: true,
      message: "Your bookings retrieved successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load your bookings right now. Please try again."
    );
  }
};

export const getManagerBookingsController = async (req, res) => {
  try {
    const managerId = req.user.id;

    const bookings = await getManagerBookings(managerId);

    return res.status(200).send({
      success: true,
      data: bookings,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load bookings right now. Please try again."
    );
  }
};

export const getManagerAnalyticsOverviewController = async (req, res) => {
  try {
    const result = await getManagerAnalyticsOverview(req.user.id);

    return res.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load manager analytics right now. Please try again."
    );
  }
};

export const getManagerMonthlyRevenueController = async (req, res) => {
  try {
    const result = await getManagerMonthlyRevenue(req.user.id);

    return res.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load revenue analytics right now. Please try again."
    );
  }
};

export const getManagerBookingStatusDistributionController = async (
  req,
  res
) => {
  try {
    const result = await getManagerBookingStatusDistribution(req.user.id);

    return res.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load booking analytics right now. Please try again."
    );
  }
};

export const getManagerPopularPackagesController = async (req, res) => {
  try {
    const result = await getManagerPopularPackages(req.user.id);

    return res.status(200).send({
      success: true,
      totalPackages: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load package analytics right now. Please try again."
    );
  }
};

export const getManagerAwaitingPaymentsController = async (req, res) => {
  try {
    const result = await getManagerAwaitingPayments(req.user.id);

    return res.status(200).send({
      success: true,
      totalBookings: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load completed bookings awaiting payment right now. Please try again."
    );
  }
};

export const cancelBookingController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await cancelBooking(id, req.user.id);

    return res.status(200).send({
      success: true,
      message: "Booking cancelled successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to cancel this booking right now. Please try again."
    );
  }
};
