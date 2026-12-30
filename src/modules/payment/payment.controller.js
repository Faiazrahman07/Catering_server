import {
  initiatePayment,
  verifyPayment,
  handleStripeWebhook,
  getCustomerPaymentHistory,
  getManagerPaymentHistory,
  getAllPayments,
} from "./payment.service.js";

import { stripe } from "./payment.config.js";

export const initiatePaymentController = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).send({
        success: false,
        message: "Booking ID is required!",
      });
    }

    const result = await initiatePayment(bookingId, req.user);

    return res.status(200).send({
      success: true,
      message: "Stripe checkout session created successfully!",
      data: result,
    });
  } catch (error) {
    console.error("Stripe Payment Initialization Error:", error);

    return res.status(400).send({
      success: false,
      message: error.message || "Payment initialization failed!",
    });
  }
};

export const paymentSuccessController = async (req, res) => {
  try {
    const { session_id } = req.query;

    if (!session_id) {
      return res.redirect(
        `${process.env.CLIENT_URL}/dashboard/customer/payments/fail`
      );
    }

    await verifyPayment(session_id);

    return res.redirect(
      `${process.env.CLIENT_URL}/dashboard/customer/payments/success`
    );
  } catch (error) {
    console.error("Stripe Payment Verification Error:", error);

    return res.redirect(
      `${process.env.CLIENT_URL}/dashboard/customer/payments/fail`
    );
  }
};

export const stripeWebhookController = async (req, res) => {
  try {
    const signature = req.headers["stripe-signature"];

    if (!signature) {
      return res.status(400).send("Missing Stripe signature");
    }

    const event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    await handleStripeWebhook(event);

    return res.status(200).send({
      received: true,
    });
  } catch (error) {
    console.error("Stripe Webhook Error:", error.message);

    return res.status(400).send({
      success: false,
      message: `Webhook Error: ${error.message}`,
    });
  }
};

export const paymentCancelController = async (req, res) => {
  return res.redirect(
    `${process.env.CLIENT_URL}/dashboard/customer/payments/cancel`
  );
};

export const getCustomerPaymentHistoryController = async (req, res) => {
  try {
    const result = await getCustomerPaymentHistory(req.user.id);

    return res.status(200).send({
      success: true,
      message: "Customer payment history retrieved successfully!",
      data: result,
    });
  } catch (error) {
    return res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const getManagerPaymentHistoryController = async (req, res) => {
  try {
    const result = await getManagerPaymentHistory(req.user.id);

    return res.status(200).send({
      success: true,
      message: "Manager payment history retrieved successfully!",
      data: result,
    });
  } catch (error) {
    return res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const getAllPaymentsController = async (req, res) => {
  try {
    const result = await getAllPayments();

    return res.status(200).send({
      success: true,
      message: "All payment transactions retrieved successfully!",
      data: result,
    });
  } catch (error) {
    return res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};