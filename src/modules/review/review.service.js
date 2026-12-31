import { ObjectId } from "mongodb";
import { bookingCollection } from "../bookings/booking.model.js";
import { reviewCollection } from "./review.model.js";
import { AppError, isValidObjectId } from "../../utils/http.js";

export const createReview = async (bookingId, customerId, comment) => {
  if (!isValidObjectId(bookingId)) {
    throw new AppError("Invalid booking ID!", 400);
  }

  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
    customerId,
  });

  if (!booking) {
    throw new AppError("Booking not found!", 404);
  }

  if (booking.bookingStatus !== "Completed") {
    throw new AppError("You can only review completed bookings!", 400);
  }

  const existingReview = await reviewCollection().findOne({
    bookingId: booking._id,
  });

  if (existingReview) {
    throw new AppError("You have already reviewed this booking!", 409);
  }

  const normalizedComment = typeof comment === "string" ? comment.trim() : "";

  if (!normalizedComment) {
    throw new AppError("Review comment is required!", 400);
  }

  if (normalizedComment.length > 1000) {
    throw new AppError("Review comment must be 1000 characters or fewer!", 400);
  }

  const reviewData = {
    bookingId: booking._id,
    customerId,
    managerId: booking.managerId,
    packageId: booking.packageId,
    comment: normalizedComment,
    createdAt: new Date(),
  };

  return await reviewCollection().insertOne(reviewData);
};

export const getMyReviews = async (customerId) => {
  const reviews = await reviewCollection()
    .find({ customerId })
    .sort({ createdAt: -1 })
    .toArray();

  return reviews;
};
