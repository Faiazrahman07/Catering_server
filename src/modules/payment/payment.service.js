import { ObjectId } from "mongodb";
import { randomUUID } from "crypto";
import { client } from "../../config/db.js";
import { sslcommerz } from "./payment.config.js";
import { paymentCollection } from "./payment.model.js";
import { bookingCollection } from "../bookings/booking.model.js";

export const initiatePayment = async (bookingId, user) => {
  // Step 1: Validate Booking ID
  if (!ObjectId.isValid(bookingId)) {
    throw new Error("Invalid Booking ID!");
  }

  // Step 2: Find Booking
  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

  // Step 3: Check Booking Ownership
  if (booking.customerId !== user.id) {
    throw new Error("You cannot pay for this booking!");
  }

  // Step 4: Check Booking Status
  if (booking.bookingStatus !== "Completed") {
    throw new Error("Payment is only allowed after service completion!");
  }

  // Step 5: Check Payment Status
  if (booking.paymentStatus === "Paid") {
    throw new Error("This booking is already paid!");
  }

  // Step 6: Check Existing Pending Payment
  const existingPayment = await paymentCollection().findOne({
    bookingId,
    status: "Pending",
  });

  if (existingPayment) {
    throw new Error("A payment is already processing!");
  }

  // Step 7: Generate Transaction ID
  const transactionId = randomUUID();

  // Step 8: Prepare Payment Data
  const paymentData = {
    total_amount: booking.totalAmount,
    currency: "BDT",
    tran_id: transactionId,

    success_url: `${process.env.SERVER_URL}/api/payments/success`,
    fail_url: `${process.env.SERVER_URL}/api/payments/fail`,
    cancel_url: `${process.env.SERVER_URL}/api/payments/cancel`,
    ipn_url: `${process.env.SERVER_URL}/api/payments/ipn`,

    shipping_method: "NO",
    product_name: "Catering Service",
    product_category: "Catering",
    product_profile: "general",

    cus_name: user.name,
    cus_email: user.email,
    cus_add1: "Bangladesh",
    cus_city: "Cumilla",
    cus_country: "Bangladesh",
    cus_phone: user.phone || "01700000000",
  };

  // Step 9: Save Payment
  try {
    await paymentCollection().insertOne({
      bookingId,
      customerId: user.id,
      managerId: booking.managerId,
      transactionId,
      amount: booking.totalAmount,
      currency: "BDT",
      status: "Pending",
      createdAt: new Date(),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new Error("A payment is already processing for this booking!");
    }

    throw error;
  }

  // Step 10: Initialize SSLCommerz
  try {
    const response = await sslcommerz.init(paymentData);

    if (!response?.GatewayPageURL) {
      throw new Error("Failed to initialize payment session!");
    }

    return {
      paymentUrl: response.GatewayPageURL,
      transactionId,
    };
  } catch (error) {
    // Mark failed if gateway session initialization fails
    await paymentCollection().updateOne(
      {
        transactionId,
        status: "Pending",
      },
      {
        $set: {
          status: "Failed",
          updatedAt: new Date(),
          failureReason: error.message,
        },
      }
    );

    throw new Error("Payment initialization failed!");
  }
};
export const verifyPayment = async (val_id) => {
  // Step 1: Verify transaction with SSLCommerz
  const validation = await sslcommerz.validate({
    val_id,
  });

  // Step 2: Check transaction status
  if (!["VALID", "VALIDATED"].includes(validation.status)) {
    throw new Error("Payment verification failed!");
  }

  // Step 3: Check transaction risk
  if (Number(validation.risk_level) === 1) {
    throw new Error("Payment is under risk review!");
  }

  // Step 4: Find payment
  const payment = await paymentCollection().findOne({
    transactionId: validation.tran_id,
  });

  if (!payment) {
    throw new Error("Payment record not found!");
  }

  // Step 5: Check amount and currency
  if (
    Number(validation.amount) !== Number(payment.amount) ||
    validation.currency !== payment.currency
  ) {
    throw new Error("Payment amount or currency mismatch!");
  }

  // Step 6: Prevent duplicate verification
  if (payment.status === "Paid") {
    return {
      message: "Payment already verified!",
      transactionId: payment.transactionId,
    };
  }

  if (payment.status !== "Pending") {
    throw new Error("Payment is not pending!");
  }

  // Step 7: Find booking
  const booking = await bookingCollection().findOne({
    _id: new ObjectId(payment.bookingId),
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

  if (
    booking.bookingStatus !== "Completed" ||
    booking.paymentStatus !== "Unpaid" ||
    Number(booking.totalAmount) !== Number(payment.amount)
  ) {
    throw new Error("Booking verification failed!");
  }

  // Step 8: Start MongoDB Transaction
  const session = client.startSession();

  try {
    await session.withTransaction(async () => {
      // Update Payment Collection
      const paymentResult = await paymentCollection().updateOne(
        {
          _id: payment._id,
          status: "Pending",
        },
        {
          $set: {
            status: "Paid",
            validationId: validation.val_id,
            bankTransactionId: validation.bank_tran_id,
            paidAt: new Date(),
          },
        },
        { session }
      );

      if (paymentResult.modifiedCount !== 1) {
        throw new Error("Payment could not be updated!");
      }

      // Update Booking Collection
      const bookingResult = await bookingCollection().updateOne(
        {
          _id: booking._id,
          bookingStatus: "Completed",
          paymentStatus: "Unpaid",
        },
        {
          $set: {
            paymentStatus: "Paid",
          },
        },
        { session }
      );

      if (bookingResult.modifiedCount !== 1) {
        throw new Error("Booking payment status could not be updated!");
      }
    });

    return {
      message: "Payment verified successfully!",
      transactionId: payment.transactionId,
    };
  } finally {
    // Step 9: End MongoDB Session
    await session.endSession();
  }
};
export const updatePaymentStatus = async (transactionId, status) => {
  // Step 1: Find payment
  const payment = await paymentCollection().findOne({
    transactionId,
  });

  if (!payment) {
    throw new Error("Payment record not found!");
  }

  // Step 2: Prevent changing an already paid payment
  if (payment.status === "Paid") {
    throw new Error("This payment is already completed!");
  }

  // Step 3: Update payment status
  const result = await paymentCollection().updateOne(
    {
      _id: payment._id,
      status: "Pending",
    },
    {
      $set: {
        status,
        updatedAt: new Date(),
      },
    }
  );

  if (result.modifiedCount === 0) {
    throw new Error("Payment status could not be updated!");
  }

  return {
    transactionId,
    status,
  };
};
export const getCustomerPaymentHistory = async (customerId) => {
  const payments = await paymentCollection()
    .find({
      customerId,
    })
    .sort({ createdAt: -1 })
    .toArray();

  return payments;
};

export const getAllPayments = async () => {
  const payments = await paymentCollection()
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  return payments;
};


// Manager Payment History
export const getManagerPaymentHistory = async (managerId) => {
  const payments = await paymentCollection()
    .find({
      managerId,
    })
    .sort({ createdAt: -1 })
    .toArray();

  return payments;
};