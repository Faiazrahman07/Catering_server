import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "reviews";

export const reviewCollection = () => {
  const db = getDB();
  return db.collection(COLLECTION_NAME);
};