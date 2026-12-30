import {
  createPackage,
  getAllPackages,
  getPackageById,
  updatePackage,
  deletePackage,
  getManagerPackages,
} from "./package.service.js";
import { ObjectId } from "mongodb";
import { categoryCollection } from "../category/category.model.js";
// Create Package
export const createPackageController = async (req, res) => {
  try {
    const {
      name,
      description,
        image,
      categoryId,
      pricePerPerson,
      minGuests,
      maxGuests,
      menuItems,
      isAvailable,
    } = req.body;

    // Required field validation
    if (
      !name ||
      !description ||
      !categoryId ||
      pricePerPerson === undefined ||
      minGuests === undefined ||
      maxGuests === undefined
    ) {
      return res.status(400).send({
        success: false,
        message: "All required fields must be provided!",
      });
    }
// Check whether category exists
const category = await categoryCollection().findOne({
  _id: new ObjectId(categoryId),
});

if (!category) {
  return res.status(404).send({
    success: false,
    message: "Category not found!",
  });
}
    // Number validation
    const price = Number(pricePerPerson);
    const min = Number(minGuests);
    const max = Number(maxGuests);

    if (
      !Number.isFinite(price) ||
      !Number.isInteger(min) ||
      !Number.isInteger(max) ||
      price <= 0 ||
      min <= 0 ||
      max < min
    ) {
      return res.status(400).send({
        success: false,
        message: "Invalid price or guest limit!",
      });
    }

    const packageData = {
      name: name.trim(),
      description: description.trim(),
      categoryId,
        image,
      pricePerPerson: price,
      minGuests: min,
      maxGuests: max,
      menuItems: Array.isArray(menuItems) ? menuItems : [],
      isAvailable: isAvailable ?? true,
      managerId: req.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await createPackage(packageData);

    res.status(201).send({
      success: true,
      message: "Package created successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to create package",
      error: error.message,
    });
  }
};

// Get All Packages
export const getAllPackagesController = async (req, res) => {
  try {
    const result = await getAllPackages();

    res.status(200).send({
      success: true,
      message: "Packages retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to retrieve packages",
      error: error.message,
    });
  }
};

// Get Package By ID
export const getPackageByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await getPackageById(id);

    if (!result) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Package retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to retrieve package",
      error: error.message,
    });
  }
};

// Update Package
export const updatePackageController = async (req, res) => {
  try {
    const { id } = req.params;
    const { managerId, ...packageData } = req.body;

    delete packageData._id;
    delete packageData.createdAt;

    const result = await updatePackage(id, {
      ...packageData,
      updatedAt: new Date(),
    }, req.user.id);

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Package updated successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to update package",
      error: error.message,
    });
  }
};

// Delete Package
export const deletePackageController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await deletePackage(id, req.user.id);

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Package deleted successfully!",
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to delete package",
      error: error.message,
    });
  }
};

// Get Manager Packages
export const getManagerPackagesController = async (req, res) => {
  try {
    const managerId = req.user.id;

    const packages = await getManagerPackages(managerId);

    res.status(200).send({
      success: true,
      data: packages,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};