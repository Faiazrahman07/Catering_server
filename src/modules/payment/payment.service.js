import { ObjectId } from "mongodb";
import { randomUUID } from "crypto";
import { client } from "../../config/db.js";
import { stripe } from "./payment.config.js";
import { paymentCollection } from "./payment.model.js";
import { bookingCollection } from "../bookings/booking.model.js";

const CURRENCY = "bdt";

export const initiatePayment = async (bookingId, user) => {
  if (!ObjectId.isValid(bookingId)) {
    throw new Error("Invalid Booking ID!");
  }

  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

  if (booking.customerId !== user.id) {
    throw new Error("You cannot pay for this booking!");
  }

  if (booking.bookingStatus !== "Completed") {
    throw new Error("Payment is only allowed after service completion!");
  }

  if (booking.paymentStatus === "Paid") {
    throw new Error("This booking is already paid!");
  }

const existingPayment = await paymentCollection().findOne({
  bookingId,
  status: "Pending",
});

if (existingPayment) {
  if (existingPayment.stripeSessionId) {
    const existingSession = await stripe.checkout.sessions.retrieve(
      existingPayment.stripeSessionId
    );

    if (existingSession.status === "open" && existingSession.url) {
      return {
        paymentUrl: existingSession.url,
        transactionId: existingPayment.transactionId,
        sessionId: existingSession.id,
      };
    }

    if (existingSession.status === "complete") {
      if (existingSession.payment_status === "paid") {
        await processSuccessfulPayment(existingSession);

        throw new Error("This booking is already paid!");
      }

      throw new Error("Payment is still processing!");
    }

    if (existingSession.status === "expired") {
      await paymentCollection().updateOne(
        {
          _id: existingPayment._id,
          status: "Pending",
        },
        {
          $set: {
            status: "Failed",
            failureReason: "Checkout session expired",
            updatedAt: new Date(),
          },
        }
      );
    }
  } else {
    await paymentCollection().updateOne(
      {
        _id: existingPayment._id,
        status: "Pending",
      },
      {
        $set: {
          status: "Failed",
          failureReason: "Stripe session was not created",
          updatedAt: new Date(),
        },
      }
    );
  }
}

  const amount = Number(booking.totalAmount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid booking payment amount!");
  }

  const amountInSmallestUnit = Math.round(amount * 100);

  if (!Number.isSafeInteger(amountInSmallestUnit)) {
    throw new Error("Invalid payment amount!");
  }

  const transactionId = randomUUID();

  let payment;

  try {
    const result = await paymentCollection().insertOne({
      bookingId,
      customerId: user.id,
      managerId: booking.managerId,
      transactionId,
      amount,
      currency: "BDT",
      status: "Pending",
      createdAt: new Date(),
    });

    payment = result.insertedId;
  } catch (error) {
    if (error.code === 11000) {
      throw new Error("A payment is already processing for this booking!");
    }

    throw error;
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",


      customer_email: user.email,

      line_items: [
        {
          price_data: {
            currency: CURRENCY,
            product_data: {
              name: "CaterPro Catering Service",
              description: "Completed catering booking payment",
            },
            unit_amount: amountInSmallestUnit,
          },
          quantity: 1,
        },
      ],

      metadata: {
        bookingId,
        customerId: user.id,
        paymentId: payment.toString(),
        transactionId,
      },

      success_url: `${process.env.SERVER_URL}/api/payments/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url: `${process.env.SERVER_URL}/api/payments/cancel`,
    });

    await paymentCollection().updateOne(
      { _id: payment },
      {
        $set: {
          stripeSessionId: session.id,
          updatedAt: new Date(),
        },
      }
    );

    return {
      paymentUrl: session.url,
      transactionId,
      sessionId: session.id,
    };
  } catch (error) {
    console.error("Stripe Checkout Initialization Error:", error);

    await paymentCollection().updateOne(
      {
        _id: payment,
        status: "Pending",
      },
      {
        $set: {
          status: "Failed",
          failureReason: error.message,
          updatedAt: new Date(),
        },
      }
    );

    throw error;
  }
};

const processSuccessfulPayment = async (stripeSession) => {
  if (stripeSession.payment_status !== "paid") {
    throw new Error("Payment is not completed!");
  }

  const {
    bookingId,
    customerId,
    paymentId,
    transactionId,
  } = stripeSession.metadata || {};

  if (
    !ObjectId.isValid(bookingId) ||
    !ObjectId.isValid(paymentId)
  ) {
    throw new Error("Invalid payment metadata!");
  }

  if (stripeSession.currency !== CURRENCY) {
    throw new Error("Payment currency mismatch!");
  }

  const payment = await paymentCollection().findOne({
    _id: new ObjectId(paymentId),
    transactionId,
    stripeSessionId: stripeSession.id,
  });

  if (!payment) {
    throw new Error("Payment record not found!");
  }

  if (payment.status === "Paid") {
    return {
      message: "Payment already verified!",
      transactionId: payment.transactionId,
    };
  }

  if (payment.status !== "Pending") {
    throw new Error("Payment is not pending!");
  }

  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
    customerId,
  });

  if (!booking) {
    throw new Error("Booking not found!");
  }

  const expectedAmount = Math.round(
    Number(booking.totalAmount) * 100
  );

  if (
    booking.bookingStatus !== "Completed" ||
    booking.paymentStatus !== "Unpaid" ||
    Number(booking.totalAmount) !== Number(payment.amount) ||
    stripeSession.amount_total !== expectedAmount
  ) {
    throw new Error("Booking or payment verification failed!");
  }

  const dbSession = client.startSession();

  try {
    await dbSession.withTransaction(async () => {
      const paymentResult = await paymentCollection().updateOne(
        {
          _id: payment._id,
          status: "Pending",
        },
        {
          $set: {
            status: "Paid",
            stripePaymentIntentId:
              typeof stripeSession.payment_intent === "string"
                ? stripeSession.payment_intent
                : stripeSession.payment_intent?.id,
            paidAt: new Date(),
            updatedAt: new Date(),
          },
        },
        { session: dbSession }
      );

      if (paymentResult.modifiedCount !== 1) {
        throw new Error("Payment could not be updated!");
      }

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
        { session: dbSession }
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
    await dbSession.endSession();
  }
};

export const verifyPayment = async (sessionId) => {
  if (!sessionId) {
    throw new Error("Stripe Session ID is required!");
  }

  const stripeSession = await stripe.checkout.sessions.retrieve(
    sessionId
  );

  return await processSuccessfulPayment(stripeSession);
};

export const handleStripeWebhook = async (event) => {
  if (event.type === "checkout.session.completed") {
    return await processSuccessfulPayment(event.data.object);
  }

  if (event.type === "checkout.session.expired") {
    const stripeSession = event.data.object;

    await paymentCollection().updateOne(
      {
        stripeSessionId: stripeSession.id,
        status: "Pending",
      },
      {
        $set: {
          status: "Failed",
          failureReason: "Checkout session expired",
          updatedAt: new Date(),
        },
      }
    );
  }

  return { received: true };
};

export const updatePaymentStatus = async (transactionId, status) => {
  const payment = await paymentCollection().findOne({
    transactionId,
  });

  if (!payment) {
    throw new Error("Payment record not found!");
  }

  if (payment.status === "Paid") {
    throw new Error("This payment is already completed!");
  }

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
  return await paymentCollection()
    .find({ customerId })
    .sort({ createdAt: -1 })
    .toArray();
};

export const getAllPayments = async () => {
  return await paymentCollection()
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
};

export const getManagerPaymentHistory = async (managerId) => {
  return await paymentCollection()
    .find({ managerId })
    .sort({ createdAt: -1 })
    .toArray();
};