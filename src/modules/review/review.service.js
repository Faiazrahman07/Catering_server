import { ObjectId } from "mongodb";
import { bookingCollection } from "../bookings/booking.model.js";
import { reviewCollection } from "./review.model.js";

export const createReview = async (bookingId, customerId, comment) => {
  // 1. Booking খুঁজে বের করা
  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
    customerId,
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

  // 2. Booking Completed কি না যাচাই
  if (booking.bookingStatus !== "Completed") {
    throw new Error("You can only review completed bookings!");
  }

  // 3. আগে Review দেওয়া হয়েছে কি না যাচাই
  const existingReview = await reviewCollection().findOne({
    bookingId: booking._id,
  });

  if (existingReview) {
    throw new Error("You have already reviewed this booking!");
  }

  // 4. Review তৈরি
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