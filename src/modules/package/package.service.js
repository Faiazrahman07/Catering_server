import { packageCollection } from "./package.model.js";

export const createPackage = async (packageData) => {
  const result = await packageCollection().insertOne(packageData);

  return result;
};