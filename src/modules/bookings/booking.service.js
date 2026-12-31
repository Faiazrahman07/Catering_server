import { ObjectId } from "mongodb";
import { bookingCollection } from "./booking.model.js";
import { packageCollection } from "../package/package.model.js";
import { AppError, isValidObjectId } from "../../utils/http.js";
import { createNotificationSafely } from "../notification/notification.service.js";
import {
  getMonthlyRevenue as getMonthlyRevenueAnalytics,
  getBookingStatusDistribution as getBookingStatusDistributionAnalytics,
  getPopularPackages as getPopularPackagesAnalytics,
  getCompletedAwaitingPaymentBookings as getCompletedAwaitingPaymentBookingsAnalytics,
  getManagerAnalyticsOverview as getManagerAnalyticsOverviewAnalytics,
} from "../analytics/analytics.service.js";

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const getLocalDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const validateAndNormalizeEventDate = (rawEventDate) => {
  if (rawEventDate === undefined || rawEventDate === null || rawEventDate === "") {
    throw new AppError("Event date is required!", 400);
  }

  let eventDate = rawEventDate;
  let dateKey;

  if (typeof rawEventDate === "string") {
    const trimmedDate = rawEventDate.trim();

    if (!trimmedDate) {
      throw new AppError("Event date is required!", 400);
    }

    if (DATE_ONLY_PATTERN.test(trimmedDate)) {
      const [year, month, day] = trimmedDate.split("-").map(Number);
      const parsed = new Date(Date.UTC(year, month - 1, day));

      if (
        parsed.getUTCFullYear() !== year ||
        parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day
      ) {
        throw new AppError("Please provide a valid event date!", 400);
      }

      dateKey = trimmedDate;
      eventDate = trimmedDate;
    } else {
      const parsed = new Date(trimmedDate);

      if (Number.isNaN(parsed.getTime())) {
        throw new AppError("Please provide a valid event date!", 400);
      }

      dateKey = getLocalDateKey(parsed);
      eventDate = trimmedDate;
    }
  } else if (rawEventDate instanceof Date) {
    if (Number.isNaN(rawEventDate.getTime())) {
      throw new AppError("Please provide a valid event date!", 400);
    }

    dateKey = getLocalDateKey(rawEventDate);
    eventDate = rawEventDate;
  } else {
    throw new AppError("Please provide a valid event date!", 400);
  }

  const todayKey = getLocalDateKey(new Date());

  if (dateKey < todayKey) {
    throw new AppError("Event date cannot be in the past!", 400);
  }

  return eventDate;
};

const updateBookingStatusType = (status) => {
  const statusTypes = {
    Confirmed: "booking_confirmed",
    Rejected: "booking_rejected",
    Preparation: "booking_preparation",
    "In Progress": "booking_in_progress",
    Completed: "booking_completed",
  };

  return statusTypes[status] || "booking_status";
};

const updateBookingStatusMessage = (status, eventLocation) => {
  const locationLabel = eventLocation || "your event";
  const statusMessages = {
    Confirmed: `Your booking for ${locationLabel} has been confirmed by the caterer.`,
    Rejected: `Unfortunately, your booking for ${locationLabel} was rejected by the caterer.`,
    Preparation: `Your booking for ${locationLabel} is now being prepared.`,
    "In Progress": `Your catering service for ${locationLabel} is now in progress.`,
    Completed: `Your catering service for ${locationLabel} has been completed. You can now complete your payment.`,
  };

  return statusMessages[status] || `Your booking status changed to ${status}.`;
};

// Create Booking
export const createBooking = async (bookingData) => {
  const { packageId, eventDate, eventLocation, guestCount, specialRequirements } =
    bookingData;

  if (!isValidObjectId(packageId)) {
    throw new AppError("Please select a valid catering package!", 400);
  }

  const normalizedEventDate = validateAndNormalizeEventDate(eventDate);

  if (typeof eventLocation !== "string" || !eventLocation.trim()) {
    throw new AppError("Event location is required!", 400);
  }

  const location = eventLocation.trim();

  if (location.length > 300) {
    throw new AppError("Event location must be 300 characters or fewer!", 400);
  }

  if (specialRequirements !== undefined && specialRequirements !== null) {
    if (typeof specialRequirements !== "string") {
      throw new AppError("Special requirements must be text!", 400);
    }

    if (specialRequirements.trim().length > 1000) {
      throw new AppError(
        "Special requirements must be 1000 characters or fewer!",
        400
      );
    }
  }

  const selectedPackage = await packageCollection().findOne({
    _id: new ObjectId(packageId),
  });

  if (!selectedPackage) {
    throw new AppError("Selected package was not found!", 404);
  }

  if (selectedPackage.isAvailable === false) {
    throw new AppError(
      "This package is currently unavailable for booking!",
      400
    );
  }

  const totalGuests = Number(guestCount);

  if (!Number.isInteger(totalGuests) || totalGuests <= 0) {
    throw new AppError("Guest count must be a positive whole number!", 400);
  }

  const minGuests = Number(selectedPackage.minGuests);
  const maxGuests = Number(selectedPackage.maxGuests);
  const hasMinGuests = Number.isInteger(minGuests) && minGuests > 0;
  const hasMaxGuests = Number.isInteger(maxGuests) && maxGuests > 0;

  if (hasMinGuests && totalGuests < minGuests) {
    throw new AppError(
      `Guest count must be at least ${minGuests} for this package!`,
      400
    );
  }

  if (hasMaxGuests && totalGuests > maxGuests) {
    throw new AppError(
      `Guest count cannot exceed ${maxGuests} for this package!`,
      400
    );
  }

  const pricePerPerson = Number(selectedPackage.pricePerPerson);

  if (!Number.isFinite(pricePerPerson) || pricePerPerson <= 0) {
    throw new AppError(
      "This package is not available for booking right now!",
      400
    );
  }

  const totalAmount = pricePerPerson * totalGuests;

  const newBooking = {
    packageId: new ObjectId(packageId),
    customerId: bookingData.customerId,
    managerId: selectedPackage.managerId,
    eventDate: normalizedEventDate,
    eventLocation: location,
    guestCount: totalGuests,
    specialRequirements:
      typeof specialRequirements === "string"
        ? specialRequirements.trim()
        : "",
    pricePerPerson,
    totalAmount,
    bookingStatus: "Pending",
    paymentStatus: "Unpaid",
    createdAt: new Date(),
  };

  const result = await bookingCollection().insertOne(newBooking);
  const bookingId = result.insertedId;

  await createNotificationSafely({
    userId: bookingData.customerId,
    type: "booking_created",
    title: "Booking submitted",
    message: `Your booking request for ${location} on ${normalizedEventDate} has been sent to the caterer.`,
    bookingId,
    metadata: {
      status: "Pending",
      packageId,
    },
  });

  await createNotificationSafely({
    userId: selectedPackage.managerId,
    type: "new_booking",
    title: "New booking request",
    message: `A new booking request for ${location} on ${normalizedEventDate} is waiting for your review.`,
    bookingId,
    metadata: {
      status: "Pending",
      packageId,
    },
  });

  return result;
};

// Get All Bookings
export const getAllBookings = async () => {
  return await bookingCollection().find().toArray();
};

// Get Booking By ID
export const getBookingById = async (id) => {
  if (!isValidObjectId(id)) {
    throw new AppError("Invalid booking ID!", 400);
  }

  return await bookingCollection().findOne({
    _id: new ObjectId(id),
  });
};

// Update Booking Status (Manager)
export const updateBookingStatus = async (id, status, managerId) => {
  if (!isValidObjectId(id)) {
    throw new AppError("Invalid booking ID!", 400);
  }

  if (typeof status !== "string" || !status.trim()) {
    throw new AppError("Booking status is required!", 400);
  }

  const booking = await bookingCollection().findOne({
    _id: new ObjectId(id),
  });

  if (!booking) {
    throw new AppError("Booking not found!", 404);
  }

  // Verify booking ownership
  if (booking.managerId !== managerId) {
    throw new AppError("You cannot update this booking!", 403);
  }

  const allowedTransitions = {
    Pending: ["Confirmed", "Rejected"],
    Confirmed: ["Preparation"],
    Preparation: ["In Progress"],
    "In Progress": ["Completed"],
  };

  const nextStatuses = allowedTransitions[booking.bookingStatus];

  if (!nextStatuses || !nextStatuses.includes(status)) {
    throw new AppError(
      `Cannot change status from ${booking.bookingStatus} to ${status}!`,
      400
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

  await createNotificationSafely({
    userId: booking.customerId,
    type: updateBookingStatusType(status),
    title: `Booking ${status}`,
    message: updateBookingStatusMessage(status, booking.eventLocation),
    bookingId: booking._id,
    metadata: {
      status,
      previousStatus: booking.bookingStatus,
    },
  });

  return result;
};

// Get My Bookings
export const getMyBookings = async (customerId) => {
  return await bookingCollection().find({ customerId }).toArray();
};

// Get Manager Bookings
export const getManagerBookings = async (managerId) => {
  return await bookingCollection().find({ managerId }).toArray();
};

// Get Manager Analytics Overview
export const getManagerAnalyticsOverview = async (managerId) => {
  return await getManagerAnalyticsOverviewAnalytics(managerId);
};

// Get Manager Monthly Revenue
export const getManagerMonthlyRevenue = async (managerId) => {
  return await getMonthlyRevenueAnalytics(managerId);
};

// Get Manager Booking Status Distribution
export const getManagerBookingStatusDistribution = async (managerId) => {
  return await getBookingStatusDistributionAnalytics(managerId);
};

// Get Manager Popular Packages
export const getManagerPopularPackages = async (managerId) => {
  return await getPopularPackagesAnalytics(managerId);
};

// Get Manager Completed Bookings Awaiting Payment
export const getManagerAwaitingPayments = async (managerId) => {
  return await getCompletedAwaitingPaymentBookingsAnalytics(managerId);
};

// Cancel Booking (Customer)
export const cancelBooking = async (bookingId, customerId) => {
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

  if (booking.bookingStatus !== "Pending") {
    throw new AppError("Only pending bookings can be cancelled!", 400);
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
    throw new AppError("Booking cancellation failed!", 409);
  }

  await createNotificationSafely({
    userId: customerId,
    type: "booking_cancelled",
    title: "Booking cancelled",
    message: `Your booking for ${booking.eventLocation || "your event"} has been cancelled.`,
    bookingId: booking._id,
    metadata: {
      status: "Cancelled",
    },
  });

  await createNotificationSafely({
    userId: booking.managerId,
    type: "booking_cancelled_by_customer",
    title: "Booking cancelled",
    message: `A customer cancelled the booking for ${booking.eventLocation || "their event"}.`,
    bookingId: booking._id,
    metadata: {
      status: "Cancelled",
    },
  });

  return result;
};
