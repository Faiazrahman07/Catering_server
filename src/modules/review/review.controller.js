import { createReview } from "./review.service.js";

export const createReviewController = async (req, res) => {
  try {
    const { bookingId, comment } = req.body;

    if (!bookingId || !comment) {
      return res.status(400).send({
        success: false,
        message: "Booking ID and comment are required!",
      });
    }

    const result = await createReview(
      bookingId,
      req.user.id,
      comment
    );

    res.status(201).send({
      success: true,
      message: "Review submitted successfully!",
      data: result,
    });
  } catch (error) {
    res.status(400).send({
      success: false,
      message: error.message,
    });
  }
};