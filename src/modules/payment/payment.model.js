import { getDB } from "../../config/db.js";

export const paymentCollection = () => {
  return getDB().collection("payments");
};

export const createPaymentIndexes = async () => {
  // Unique Transaction ID
  await paymentCollection().createIndex(
    { transactionId: 1 },
    { unique: true }
  );

  
  // One pending payment per booking
  await paymentCollection().createIndex(
    { bookingId: 1 },
    {
      unique: true,
      partialFilterExpression: {
        status: "Pending",
      },
    }
  );
};