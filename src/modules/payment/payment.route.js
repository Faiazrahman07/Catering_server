import express from "express";

import {
  initiatePaymentController,
  paymentSuccessController,
  paymentCancelController,
  stripeWebhookController,
  getCustomerPaymentHistoryController,
  getManagerPaymentHistoryController,
  getAllPaymentsController,
} from "./payment.controller.js";

import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();


router.post(
  "/initiate",
  authenticateUser,
  authorizeRoles("Customer"),
  initiatePaymentController
);


router.get("/success", paymentSuccessController);


router.get("/cancel", paymentCancelController);

router.post("/webhook", express.raw({ type: "application/json" }), stripeWebhookController);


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
