import {
  createBooking,
  getAllBookings,
  getBookingById,
   updateBookingStatus,
     getMyBookings,
     getManagerBookings,
     cancelBooking,
} from "./booking.service.js";


export const createBookingController = async (req, res) => {
  try {
       const bookingData = {
      ...req.body,
      customerId: req.user.id,
    };


    const result = await createBooking(bookingData);

    res.status(201).send({
      success: true,
      message: "Booking created successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const getAllBookingsController = async (req, res) => {
  try {
    const result = await getAllBookings();

    res.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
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
    if (
      req.user.role !== "Admin" &&
      booking.customerId !== req.user.id
    ) {
      return res.status(403).send({
        success: false,
        message: "You cannot access this booking!",
      });
    }

    res.status(200).send({
      success: true,
      data: booking,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const updateBookingStatusController = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await updateBookingStatus(id, status,
  req.user.id);

    res.status(200).send({
      success: true,
      message: "Booking status updated successfully!",
      data: result,
    });
  } catch (error) {
    res.status(400).send({
      success: false,
      message: error.message,
    });
  }
};

export const getMyBookingsController = async (req, res) => {
  try {
    const customerId = req.user.id;

    const result = await getMyBookings(customerId);

    res.status(200).send({
      success: true,
      message: "Your bookings retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const getManagerBookingsController = async (req, res) => {
  try {
    const managerId = req.user.id;

    const bookings = await getManagerBookings(managerId);

    res.status(200).send({
      success: true,
      data: bookings,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};


export const cancelBookingController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await cancelBooking(id, req.user.id);

    res.status(200).send({
      success: true,
      message: "Booking cancelled successfully!",
      data: result,
    });
  } catch (error) {
    res.status(400).send({
      success: false,
      message: error.message,
    });
  }
};