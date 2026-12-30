import { packageCollection } from "./package.model.js";
import { ObjectId } from "mongodb";
export const createPackage = async (packageData) => {
  const result = await packageCollection().insertOne(packageData);

  return result;
};

export const getAllPackages = async () => {
  const result = await packageCollection()
    .find({ isAvailable: true })
    .toArray();

  return result;
};
export const getPackageById = async (id) => {
  const result = await packageCollection().findOne({
    _id: new ObjectId(id),
  });

  return result;
};
export const updatePackage = async (id, packageData, managerId) => {
  const result = await packageCollection().updateOne(
    {
      _id: new ObjectId(id),
      managerId,
    },
    {
      $set: packageData,
    }
  );

  return result;
};
export const deletePackage = async (id, managerId) => {
  const result = await packageCollection().deleteOne({
    _id: new ObjectId(id),
    managerId,
  });

  return result;
};

export const getManagerPackages = async (managerId) => {
  const result = await packageCollection()
    .find({ managerId })
    .toArray();

  return result;
};

