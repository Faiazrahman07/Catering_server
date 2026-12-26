import { userCollection } from "./admin.model.js";

export const updateUserRole = async (userId, role) => {
  const result = await userCollection().updateOne(
    { _id: userId },
    {
      $set: {
        role,
        updatedAt: new Date(),
      },
    }
  );

  return result;
};