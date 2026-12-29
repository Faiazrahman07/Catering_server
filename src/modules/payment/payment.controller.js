import {
  initiatePayment,
  verifyPayment,
  getCustomerPaymentHistory,
  getManagerPaymentHistory,
  getAllPayments,
} from "./payment.service.js";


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

    res.status(200).send({
      success: true,
      message: "Payment session created successfully!",
      data: result,
    });
  } catch (error) {
    res.status(400).send({
      success: false,
      message: error.message,
    });
  }
};


export const paymentSuccessController = async (req, res) => {
  try {
    const val_id = req.body.val_id || req.query.val_id;

    if (!val_id) {
      return res.redirect(
        `${process.env.CLIENT_URL}/payment/fail`
      );
    }

    await verifyPayment(val_id);

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/success`
    );
  } catch (error) {
    return res.redirect(
      `${process.env.CLIENT_URL}/payment/fail`
    );
  }
};

// Payment Failed
export const paymentFailController = async (req, res) => {
  return res.redirect(
    `${process.env.CLIENT_URL}/payment/fail`
  );
};


export const paymentCancelController = async (req, res) => {
  return res.redirect(
    `${process.env.CLIENT_URL}/payment/cancel`
  );
};


export const paymentIPNController = async (req, res) => {
  try {
    const { val_id } = req.body;

    if (!val_id) {
      return res.status(400).send({
        success: false,
        message: "Validation ID is missing!",
      });
    }

    await verifyPayment(val_id);

    return res.status(200).send({
      success: true,
      message: "IPN processed successfully!",
    });
  } catch (error) {
    return res.status(400).send({
      success: false,
      message: error.message,
    });
  }
};

// Customer Payment History
export const getCustomerPaymentHistoryController = async (req, res) => {
  try {
    const result = await getCustomerPaymentHistory(req.user.id);

    res.status(200).send({
      success: true,
      message: "Customer payment history retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

// Manager Payment History
export const getManagerPaymentHistoryController = async (req, res) => {
  try {
    const result = await getManagerPaymentHistory(req.user.id);

    res.status(200).send({
      success: true,
      message: "Manager payment history retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

// Get All Payments
export const getAllPaymentsController = async (req, res) => {
  try {
    const result = await getAllPayments();

    res.status(200).send({
      success: true,
      message: "All payment transactions retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};