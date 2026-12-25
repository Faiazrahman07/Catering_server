import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "packages";

export const packageCollection = () => {
  const db = getDB();
  return db.collection(COLLECTION_NAME);
};
