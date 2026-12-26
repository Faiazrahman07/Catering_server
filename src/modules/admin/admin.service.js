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

export const getAllUsers = async () => {
  const result = await userCollection()
    .find(
      {},
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          image: 1,
          createdAt: 1,
        },
      }
    )
    .toArray();

  return result;
};