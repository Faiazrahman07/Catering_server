import { getDB } from "../../config/db.js";

export const userCollection = () => {
  const db = getDB();

  return db.collection("user");
};