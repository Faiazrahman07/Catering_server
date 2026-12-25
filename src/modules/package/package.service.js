import { packageCollection } from "./package.model.js";
import { ObjectId } from "mongodb";
export const createPackage = async (packageData) => {
  const result = await packageCollection().insertOne(packageData);

  return result;
};

export const getAllPackages = async () => {
  const result = await packageCollection().find().toArray();

  return result;
};
export const getPackageById = async (id) => {
  const result = await packageCollection().findOne({
    _id: new ObjectId(id),
  });

  return result;
};
export const updatePackage = async (id, packageData) => {
  const result = await packageCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: packageData }
  );

  return result;
};
export const deletePackage = async (id) => {
  const result = await packageCollection().deleteOne({
    _id: new ObjectId(id),
  });

  return result;
};