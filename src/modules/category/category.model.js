import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "categories";

export const categoryCollection = () => {
  const db = getDB();

  return db.collection(COLLECTION_NAME);
};