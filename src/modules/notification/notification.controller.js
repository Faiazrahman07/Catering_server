import {
  getNotificationsForUser,
  markNotificationRead,
  markAllNotificationsRead,
} from "./notification.service.js";
import { handleControllerError } from "../../utils/http.js";

export const getNotificationsController = async (req, res) => {
  try {
    const notifications = await getNotificationsForUser(
      req.user.id,
      req.query.limit
    );

    const unreadCount = notifications.filter((item) => !item.isRead).length;

    return res.status(200).send({
      success: true,
      data: notifications,
      unreadCount,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load notifications. Please try again."
    );
  }
};

export const markNotificationReadController = async (req, res) => {
  try {
    await markNotificationRead(req.params.id, req.user.id);

    return res.status(200).send({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to update notification. Please try again."
    );
  }
};

export const markAllNotificationsReadController = async (req, res) => {
  try {
    await markAllNotificationsRead(req.user.id);

    return res.status(200).send({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to update notifications. Please try again."
    );
  }
};
