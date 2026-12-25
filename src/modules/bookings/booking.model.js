import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "bookings";

export const bookingCollection = () => {
  const db = getDB();

  return db.collection(COLLECTION_NAME);
};