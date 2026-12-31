import express from "express";
import {
  getNotificationsController,
  markNotificationReadController,
  markAllNotificationsReadController,
} from "./notification.controller.js";
import { authenticateUser } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", authenticateUser, getNotificationsController);

router.patch(
  "/read-all",
  authenticateUser,
  markAllNotificationsReadController
);

router.patch("/:id/read", authenticateUser, markNotificationReadController);

export default router;
