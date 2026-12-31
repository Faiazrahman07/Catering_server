import { packageCollection } from "./package.model.js";
import { ObjectId } from "mongodb";
export const createPackage = async (packageData) => {
  const result = await packageCollection().insertOne(packageData);

  return result;
};

export const getAllPackages = async ({
  search,
  categoryId,
  minPrice,
  maxPrice,
  sort,
  page,
  limit,
}) => {
  const query = {
    isAvailable: true,
  };

  // Search by package name
  if (search) {
    const escapedSearch = search.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    query.name = {
      $regex: escapedSearch,
      $options: "i",
    };
  }

  // Filter by category
  if (categoryId) {
    query.categoryId = categoryId;
  }

  // Filter by price range
  if (minPrice !== undefined || maxPrice !== undefined) {
    query.pricePerPerson = {};

    if (minPrice !== undefined) {
      query.pricePerPerson.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      query.pricePerPerson.$lte = maxPrice;
    }
  }

  let sortOption = {};

  if (sort === "price_asc") {
    sortOption = { pricePerPerson: 1 };
  } else if (sort === "price_desc") {
    sortOption = { pricePerPerson: -1 };
  } else {
    sortOption = { createdAt: -1 };
  }

  
  const skip = (page - 1) * limit;

  const collection = packageCollection();

  const [packages, totalPackages] = await Promise.all([
    collection
      .find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .toArray(),

    collection.countDocuments(query),
  ]);

  return {
    packages,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalPackages / limit),
      totalPackages,
      limit,
    },
  };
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

