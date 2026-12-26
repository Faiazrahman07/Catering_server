import { ObjectId } from "mongodb";
import { bookingCollection } from "./booking.model.js";
import { packageCollection } from "../package/package.model.js";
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

export const getAllBookings = async () => {
  const result = await bookingCollection().find().toArray();
  return result;
};

export const getBookingById = async (id) => {
  const result = await bookingCollection().findOne({
    _id: new ObjectId(id),
  });

  return result;
};


export const updateBookingStatus = async (id, status,managerId) => {
  const allowedTransitions = {
    Pending: ["Confirmed", "Rejected"],
    Confirmed: ["Preparation"],
    Preparation: ["In Progress"],
    "In Progress": ["Completed"],
    managerId,
  };

  const booking = await bookingCollection().findOne({
    _id: new ObjectId(id),
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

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
  const result = await bookingCollection()
    .find({ customerId })
    .toArray();

  return result;
};
export const getManagerBookings = async (managerId) => {
  const result = await bookingCollection()
    .find({ managerId })
    .toArray();

  return result;
};