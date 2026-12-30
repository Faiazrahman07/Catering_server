import { ObjectId } from "mongodb";
import { bookingCollection } from "./booking.model.js";
import { packageCollection } from "../package/package.model.js";

// Create Booking
export const createBooking = async (bookingData) => {
  const { packageId, guestCount } = bookingData;

  const selectedPackage = await packageCollection().findOne({
    _id: new ObjectId(packageId),
  });

  if (!selectedPackage) {
    throw new Error("Package not found!");
  }

  const totalGuests = Number(guestCount);

  if (!Number.isInteger(totalGuests) || totalGuests <= 0) {
    throw new Error("Invalid guest count!");
  }

  const pricePerPerson = Number(selectedPackage.pricePerPerson);

  if (!Number.isFinite(pricePerPerson) || pricePerPerson <= 0) {
    throw new Error("Invalid package price!");
  }

  const totalAmount = pricePerPerson * totalGuests;

  const newBooking = {
    ...bookingData,
    packageId: new ObjectId(packageId),
    managerId: selectedPackage.managerId,
    guestCount: totalGuests,
    pricePerPerson,
    totalAmount,
    bookingStatus: "Pending",
    paymentStatus: "Unpaid",
    createdAt: new Date(),
  };

  const result = await bookingCollection().insertOne(newBooking);

  return result;
};

// Get All Bookings
export const getAllBookings = async () => {
  return await bookingCollection().find().toArray();
};

// Get Booking By ID
export const getBookingById = async (id) => {
  return await bookingCollection().findOne({
    _id: new ObjectId(id),
  });
};

// Update Booking Status (Manager)
export const updateBookingStatus = async (id, status, managerId) => {
  const booking = await bookingCollection().findOne({
    _id: new ObjectId(id),
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

  // Verify booking ownership
  if (booking.managerId !== managerId) {
    throw new Error("You cannot update this booking!");
  }

  const allowedTransitions = {
    Pending: ["Confirmed", "Rejected"],
    Confirmed: ["Preparation"],
    Preparation: ["In Progress"],
    "In Progress": ["Completed"],
  };

  const nextStatuses = allowedTransitions[booking.bookingStatus];

  if (!nextStatuses || !nextStatuses.includes(status)) {
    throw new Error(
      `Cannot change status from ${booking.bookingStatus} to ${status}!`
    );
  }

  const result = await bookingCollection().updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        bookingStatus: status,
        updatedAt: new Date(),
      },
    }
  );

  return result;
};

// Get My Bookings
export const getMyBookings = async (customerId) => {
  return await bookingCollection()
    .find({ customerId })
    .toArray();
};

// Get Manager Bookings
export const getManagerBookings = async (managerId) => {
  return await bookingCollection()
    .find({ managerId })
    .toArray();
};

// Cancel Booking (Customer)
export const cancelBooking = async (bookingId, customerId) => {
  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
    customerId,
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

  if (booking.bookingStatus !== "Pending") {
    throw new Error("Only pending bookings can be cancelled!");
  }

  const result = await bookingCollection().updateOne(
    {
      _id: new ObjectId(bookingId),
      customerId,
      bookingStatus: "Pending",
    },
    {
      $set: {
        bookingStatus: "Cancelled",
        updatedAt: new Date(),
      },
    }
  );

  if (result.modifiedCount === 0) {
    throw new Error("Booking cancellation failed!");
  }

  return result;
};