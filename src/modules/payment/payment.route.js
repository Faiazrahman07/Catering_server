import express from "express";

import {
  initiatePaymentController,
  paymentSuccessController,
  paymentFailController,
  paymentCancelController,
  paymentIPNController,
  getCustomerPaymentHistoryController,
  getManagerPaymentHistoryController,
  getAllPaymentsController,
} from "./payment.controller.js";

import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();

// Customer Initiates Payment
router.post(
  "/initiate",
  authenticateUser,
  authorizeRoles("Customer"),
  initiatePaymentController
);


router.post("/success", paymentSuccessController);
router.post("/fail", paymentFailController);
router.post("/cancel", paymentCancelController);
router.post("/ipn", paymentIPNController);


router.get(
  "/my-payments",
  authenticateUser,
  authorizeRoles("Customer"),
  getCustomerPaymentHistoryController
);

router.get(
  "/manager-payments",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerPaymentHistoryController
);

router.get(
  "/all-payments",
  authenticateUser,
  authorizeRoles("Admin"),
  getAllPaymentsController
);

export default router;