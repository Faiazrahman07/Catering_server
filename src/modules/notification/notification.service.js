import { ObjectId } from "mongodb";
import { notificationCollection } from "./notification.model.js";
import { AppError, isValidObjectId } from "../../utils/http.js";

export const createNotification = async ({
  userId,
  type,
  title,
  message,
  bookingId = null,
  metadata = {},
}) => {
  if (!userId || !type || !title || !message) {
    return null;
  }

  const notification = {
    userId,
    type,
    title,
    message,
    bookingId,
    metadata,
    isRead: false,
    createdAt: new Date(),
  };

  const result = await notificationCollection().insertOne(notification);

  return {
    _id: result.insertedId,
    ...notification,
  };
};

export const createNotificationSafely = async (notification) => {
  try {
    return await createNotification(notification);
  } catch (error) {
    console.error("Failed to create notification:", error);
    return null;
  }
};

export const getNotificationsForUser = async (userId, limit = 50) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);

  return await notificationCollection()
    .find({ userId })
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .toArray();
};

export const markNotificationRead = async (notificationId, userId) => {
  if (!isValidObjectId(notificationId)) {
    throw new AppError("Invalid notification ID!", 400);
  }

  const result = await notificationCollection().updateOne(
    {
      _id: new ObjectId(notificationId),
      userId,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );

  if (result.matchedCount === 0) {
    throw new AppError("Notification not found!", 404);
  }

  return result;
};

export const markAllNotificationsRead = async (userId) => {
  return await notificationCollection().updateMany(
    {
      userId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );
};
