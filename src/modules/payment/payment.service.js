import { ObjectId } from "mongodb";
import { randomUUID } from "crypto";
import { getClient } from "../../config/db.js";
import { stripe } from "./payment.config.js";
import { paymentCollection } from "./payment.model.js";
import { bookingCollection } from "../bookings/booking.model.js";
import { AppError, isValidObjectId } from "../../utils/http.js";
import { createNotificationSafely } from "../notification/notification.service.js";

const CURRENCY = "bdt";
const PAYMENT_CONFIG_ERROR_MESSAGE =
  "Payment configuration error: SERVER_URL must be configured as a valid absolute HTTPS URL.";

const isProductionRuntime = () =>
  process.env.NODE_ENV === "production" || process.env.VERCEL === "1";

const getPaymentServerBaseUrl = () => {
  const rawValue =
    process.env.SERVER_URL?.trim() ||
    process.env.BETTER_AUTH_URL?.trim() ||
    "";

  if (!rawValue) {
    throw new AppError(PAYMENT_CONFIG_ERROR_MESSAGE, 500);
  }

  const isProduction = isProductionRuntime();
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(rawValue);
  const normalizedValue = hasExplicitScheme
    ? rawValue
    : `${isProduction ? "https" : "http"}://${rawValue}`;

  let parsedUrl;
  try {
    parsedUrl = new URL(normalizedValue);
  } catch {
    throw new AppError(PAYMENT_CONFIG_ERROR_MESSAGE, 500);
  }

  const protocolAllowed =
    parsedUrl.protocol === "https:" ||
    (!isProduction && parsedUrl.protocol === "http:");

  if (
    !protocolAllowed ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new AppError(PAYMENT_CONFIG_ERROR_MESSAGE, 500);
  }

  return `${parsedUrl.origin}${parsedUrl.pathname}`.replace(/\/+$/, "");
};

export const buildStripeReturnUrls = () => {
  const baseUrl = getPaymentServerBaseUrl();
  const successUrl = `${baseUrl}/api/payments/success?session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = `${baseUrl}/api/payments/cancel`;

  try {
    const parsedSuccessUrl = new URL(successUrl);
    const parsedCancelUrl = new URL(cancelUrl);
    const isProduction = isProductionRuntime();

    const isValid = (parsedUrl) =>
      parsedUrl.protocol === "https:" ||
      (!isProduction && parsedUrl.protocol === "http:");

    if (!isValid(parsedSuccessUrl) || !isValid(parsedCancelUrl)) {
      throw new Error("Invalid payment return URL protocol");
    }
  } catch {
    throw new AppError(PAYMENT_CONFIG_ERROR_MESSAGE, 500);
  }

  return { successUrl, cancelUrl };
};

export const initiatePayment = async (bookingId, user) => {
  if (!isValidObjectId(bookingId)) {
    throw new AppError("Invalid booking ID!", 400);
  }

  const { successUrl, cancelUrl } = buildStripeReturnUrls();

  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
  });

  if (!booking) {
    throw new AppError("Booking not found!", 404);
  }

  if (booking.customerId !== user.id) {
    throw new AppError("You cannot pay for this booking!", 403);
  }

  if (booking.bookingStatus !== "Completed") {
    throw new AppError(
      "Payment is only allowed after service completion!",
      400
    );
  }

  if (booking.paymentStatus === "Paid") {
    throw new AppError("This booking is already paid!", 409);
  }

const existingPayment = await paymentCollection().findOne({
  bookingId,
  status: "Pending",
});

if (existingPayment) {
  if (existingPayment.stripeSessionId) {
    let existingSession;

    try {
      existingSession = await stripe.checkout.sessions.retrieve(
        existingPayment.stripeSessionId
      );
    } catch (error) {
      console.error("Stripe Session Retrieval Error:", error);
      throw new AppError(
        "Unable to verify the existing payment session. Please try again.",
        502
      );
    }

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

        throw new AppError("This booking is already paid!", 409);
      }

      throw new AppError("Payment is still processing!", 409);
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
    throw new AppError(
      "This booking has an invalid payment amount. Please contact support.",
      400
    );
  }

  const amountInSmallestUnit = Math.round(amount * 100);

  if (!Number.isSafeInteger(amountInSmallestUnit)) {
    throw new AppError(
      "This booking has an invalid payment amount. Please contact support.",
      400
    );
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
      throw new AppError(
        "A payment is already processing for this booking!",
        409
      );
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

      success_url: successUrl,

      cancel_url: cancelUrl,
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
          failureReason: "Unable to initialize checkout session",
          updatedAt: new Date(),
        },
      }
    );

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      "Unable to start payment with Stripe right now. Please try again.",
      502
    );
  }
};

const processSuccessfulPayment = async (stripeSession) => {
  if (stripeSession.payment_status !== "paid") {
    throw new AppError("Payment is not completed!", 400);
  }

  const {
    bookingId,
    customerId,
    paymentId,
    transactionId,
  } = stripeSession.metadata || {};

  if (
    !isValidObjectId(bookingId) ||
    !isValidObjectId(paymentId)
  ) {
    throw new AppError("Invalid payment metadata!", 400);
  }

  if (stripeSession.currency !== CURRENCY) {
    throw new AppError("Payment currency mismatch!", 400);
  }

  const payment = await paymentCollection().findOne({
    _id: new ObjectId(paymentId),
    transactionId,
    stripeSessionId: stripeSession.id,
  });

  if (!payment) {
    throw new AppError("Payment record not found!", 404);
  }

  if (payment.status === "Paid") {
    return {
      message: "Payment already verified!",
      transactionId: payment.transactionId,
    };
  }

  if (payment.status !== "Pending") {
    throw new AppError("Payment is not pending!", 409);
  }

  const booking = await bookingCollection().findOne({
    _id: new ObjectId(bookingId),
    customerId,
  });

  if (!booking) {
    throw new AppError("Booking not found!", 404);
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
    throw new AppError("Booking or payment verification failed!", 400);
  }

  const dbSession = getClient().startSession();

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
        throw new AppError("Payment could not be updated!", 409);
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
        throw new AppError(
          "Booking payment status could not be updated!",
          409
        );
      }
    });

    await createNotificationSafely({
      userId: customerId,
      type: "payment_success",
      title: "Payment successful",
      message: `Your payment of BDT ${Number(payment.amount).toLocaleString(
        "en-US",
        { maximumFractionDigits: 2 }
      )} was completed successfully.`,
      bookingId: booking._id,
      metadata: {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        amount: payment.amount,
        currency: payment.currency || "BDT",
      },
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
  if (!sessionId || typeof sessionId !== "string") {
    throw new AppError("Stripe session ID is required!", 400);
  }

  let stripeSession;

  try {
    stripeSession = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (error) {
    console.error("Stripe Session Verification Error:", error);
    throw new AppError(
      "Unable to verify the payment session with Stripe. Please try again.",
      502
    );
  }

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
    throw new AppError("Payment record not found!", 404);
  }

  if (payment.status === "Paid") {
    throw new AppError("This payment is already completed!", 409);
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
    throw new AppError("Payment status could not be updated!", 409);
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