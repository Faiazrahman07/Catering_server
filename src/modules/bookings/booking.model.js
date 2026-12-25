import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "bookings";

export const categoryCollection = () => {
  const db = getDB();

  return db.collection(COLLECTION_NAME);
};