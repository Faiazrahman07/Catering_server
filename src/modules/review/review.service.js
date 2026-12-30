import { ObjectId } from "mongodb";
import { bookingCollection } from "../bookings/booking.model.js";
import { reviewCollection } from "./review.model.js";

export const createReview = async (bookingId, customerId, comment) => {
 
  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
    customerId,
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

  if (booking.bookingStatus !== "Completed") {
    throw new Error("You can only review completed bookings!");
  }
  const existingReview = await reviewCollection().findOne({
    bookingId: booking._id,
  });

  if (existingReview) {
    throw new Error("You have already reviewed this booking!");
  }

  const reviewData = {
    bookingId: booking._id,
    customerId,
    managerId: booking.managerId,
    packageId: booking.packageId,
    comment,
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