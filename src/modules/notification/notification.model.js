import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "notifications";

export const notificationCollection = () => {
  const db = getDB();

  return db.collection(COLLECTION_NAME);
};
