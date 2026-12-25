import { ObjectId } from "mongodb";
import { categoryCollection } from "./category.model.js";


export const createCategory = async (categoryData) => {
  const result = await categoryCollection().insertOne(categoryData);

  return result;
};


export const getAllCategories = async () => {
  const result = await categoryCollection().find().toArray();

  return result;
};


export const getCategoryById = async (id) => {
  const result = await categoryCollection().findOne({
    _id: new ObjectId(id),
  });

  return result;
};


export const updateCategory = async (id, categoryData) => {
  const result = await categoryCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: categoryData }
  );

  return result;
};

export const deleteCategory = async (id) => {
  const result = await categoryCollection().deleteOne({
    _id: new ObjectId(id),
  });

  return result;
};