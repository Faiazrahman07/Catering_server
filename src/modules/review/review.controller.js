import { createReview, getMyReviews } from "./review.service.js";
import {
  AppError,
  handleControllerError,
  isValidObjectId,
} from "../../utils/http.js";

export const createReviewController = async (req, res) => {
  try {
    const { bookingId, comment } = req.body || {};

    if (!bookingId || !isValidObjectId(bookingId)) {
      throw new AppError("A valid booking ID is required!", 400);
    }

    if (typeof comment !== "string" || !comment.trim()) {
      throw new AppError("Review comment is required!", 400);
    }

    const trimmedComment = comment.trim();

    if (trimmedComment.length > 1000) {
      throw new AppError("Review comment must be 1000 characters or fewer!", 400);
    }

    const result = await createReview(bookingId, req.user.id, trimmedComment);

    return res.status(201).send({
      success: true,
      message: "Review submitted successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to submit your review right now. Please try again."
    );
  }
};

export const getMyReviewsController = async (req, res) => {
  try {
    const result = await getMyReviews(req.user.id);

    return res.status(200).send({
      success: true,
      message: "Reviews retrieved successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load your reviews right now. Please try again."
    );
  }
};
