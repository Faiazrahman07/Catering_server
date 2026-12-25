import {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBooking, updateBookingStatus,
} from "./booking.service.js";


export const createBookingController = async (req, res) => {
  try {
    const bookingData = req.body;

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

export const getBookingByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await getBookingById(id);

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

export const updateBookingStatusController = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await updateBookingStatus(id, status);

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