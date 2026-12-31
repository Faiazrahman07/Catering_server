import {
  createPackage,
  getAllPackages,
  getPackageById,
  updatePackage,
  deletePackage,
  getManagerPackages,
} from "./package.service.js";
import { categoryCollection } from "../category/category.model.js";
import { ObjectId } from "mongodb";
import {
  AppError,
  handleControllerError,
  isValidObjectId,
} from "../../utils/http.js";

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

const validateImage = (value) => {
  if (value === undefined || value === null) return "";

  if (typeof value !== "string") {
    throw new AppError("Image must be a valid URL or path!", 400);
  }

  const trimmed = value.trim();

  if (!trimmed) return "";

  if (trimmed.length > 2000) {
    throw new AppError("Image URL or path is too long!", 400);
  }

  const isRelativePath = trimmed.startsWith("/");
  const isImageData = trimmed.startsWith("data:image/");
  let isValidUrl = false;

  if (!isRelativePath && !isImageData) {
    try {
      const parsed = new URL(trimmed);
      isValidUrl = parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      isValidUrl = false;
    }
  }

  if (!isRelativePath && !isImageData && !isValidUrl) {
    throw new AppError(
      "Image must be a valid http(s) URL, an image data URL, or a path starting with /.",
      400
    );
  }

  return trimmed;
};

const validateName = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError("Package name is required!", 400);
  }

  const trimmed = value.trim();

  if (trimmed.length < 3 || trimmed.length > 100) {
    throw new AppError(
      "Package name must be between 3 and 100 characters!",
      400
    );
  }

  return trimmed;
};

const validateDescription = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError("Package description is required!", 400);
  }

  const trimmed = value.trim();

  if (trimmed.length < 10 || trimmed.length > 2000) {
    throw new AppError(
      "Description must be between 10 and 2000 characters!",
      400
    );
  }

  return trimmed;
};

const validateCategoryId = async (value) => {
  if (!isValidObjectId(value)) {
    throw new AppError("Please select a valid category!", 400);
  }

  const category = await categoryCollection().findOne({
    _id: new ObjectId(value),
  });

  if (!category) {
    throw new AppError("Category not found!", 404);
  }

  return value;
};

const validatePrice = (value) => {
  if (value === "" || value === null || value === undefined) {
    throw new AppError("Price per person is required!", 400);
  }

  const price = Number(value);

  if (!Number.isFinite(price) || price <= 0) {
    throw new AppError("Price per person must be greater than 0!", 400);
  }

  return price;
};

const validateGuestCount = (value, label) => {
  if (value === "" || value === null || value === undefined) {
    throw new AppError(`${label} is required!`, 400);
  }

  const guests = Number(value);

  if (!Number.isInteger(guests) || guests < 1) {
    throw new AppError(`${label} must be a whole number of at least 1!`, 400);
  }

  return guests;
};

const validateMenuItems = (value) => {
  if (!Array.isArray(value)) {
    throw new AppError("Menu items must be a list of dishes!", 400);
  }

  if (value.length > 100) {
    throw new AppError("A package can include at most 100 menu items!", 400);
  }

  return value.map((item) => {
    if (typeof item !== "string" || !item.trim()) {
      throw new AppError("Each menu item must be non-empty text!", 400);
    }

    const trimmed = item.trim();

    if (trimmed.length > 200) {
      throw new AppError(
        "Each menu item must be 200 characters or fewer!",
        400
      );
    }

    return trimmed;
  });
};

const validateAvailability = (value) => {
  if (typeof value !== "boolean") {
    throw new AppError("Availability must be true or false!", 400);
  }

  return value;
};


export const createPackageController = async (req, res) => {
  try {
    const body = req.body || {};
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
    } = body;

    if (
      name === undefined ||
      description === undefined ||
      categoryId === undefined ||
      pricePerPerson === undefined ||
      minGuests === undefined ||
      maxGuests === undefined
    ) {
      throw new AppError("All required fields must be provided!", 400);
    }

    const validatedName = validateName(name);
    const validatedDescription = validateDescription(description);
    const validatedCategoryId = await validateCategoryId(categoryId);
    const price = validatePrice(pricePerPerson);
    const min = validateGuestCount(minGuests, "Minimum guests");
    const max = validateGuestCount(maxGuests, "Maximum guests");

    if (max < min) {
      throw new AppError(
        "Maximum guests must be greater than or equal to minimum guests!",
        400
      );
    }

    const packageData = {
      name: validatedName,
      description: validatedDescription,
      categoryId: validatedCategoryId,
      image: validateImage(image),
      pricePerPerson: price,
      minGuests: min,
      maxGuests: max,
      menuItems:
        menuItems === undefined ? [] : validateMenuItems(menuItems),
      isAvailable:
        isAvailable === undefined
          ? true
          : validateAvailability(isAvailable),
      managerId: req.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await createPackage(packageData);

    return res.status(201).send({
      success: true,
      message: "Package created successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to create package right now. Please try again."
    );
  }
};

// Get All Packages with Search, Filter, Sort & Pagination
export const getAllPackagesController = async (req, res) => {
  try {
    const {
      search,
      categoryId,
      minPrice,
      maxPrice,
      sort = "newest",
      page = "1",
      limit = "9",
    } = req.query;

    // Validate category ID
    if (categoryId && !isValidObjectId(categoryId)) {
      throw new AppError("Invalid category ID!", 400);
    }

    // Validate price
    const min = minPrice !== undefined ? Number(minPrice) : undefined;
    const max = maxPrice !== undefined ? Number(maxPrice) : undefined;

    if (
      (min !== undefined && (!Number.isFinite(min) || min < 0)) ||
      (max !== undefined && (!Number.isFinite(max) || max < 0))
    ) {
      throw new AppError("Invalid price range!", 400);
    }

    if (min !== undefined && max !== undefined && min > max) {
      throw new AppError(
        "Minimum price cannot exceed maximum price!",
        400
      );
    }

    // Validate sorting
    const allowedSortOptions = [
      "newest",
      "price_asc",
      "price_desc",
    ];

    if (!allowedSortOptions.includes(sort)) {
      throw new AppError("Invalid sorting option!", 400);
    }

    // Validate pagination
    const currentPage = Number(page);
    const pageLimit = Number(limit);

    if (
      !Number.isInteger(currentPage) ||
      currentPage < 1 ||
      !Number.isInteger(pageLimit) ||
      pageLimit < 1 ||
      pageLimit > 100
    ) {
      throw new AppError("Invalid pagination values!", 400);
    }

    if (search && search.length > 100) {
      throw new AppError("Search text is too long!", 400);
    }

    const result = await getAllPackages({
      search: search?.trim(),
      categoryId,
      minPrice: min,
      maxPrice: max,
      sort,
      page: currentPage,
      limit: pageLimit,
    });

    return res.status(200).send({
      success: true,
      message: "Packages retrieved successfully!",
      data: result.packages,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to retrieve packages right now. Please try again."
    );
  }
};
export const getPackageByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError("Invalid package ID!", 400);
    }

    const result = await getPackageById(id);

    if (!result) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    return res.status(200).send({
      success: true,
      message: "Package retrieved successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to retrieve package right now. Please try again."
    );
  }
};

// Update Package
export const updatePackageController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError("Invalid package ID!", 400);
    }

    const body = req.body || {};
    const updates = {};

    if (hasOwn(body, "name")) {
      updates.name = validateName(body.name);
    }

    if (hasOwn(body, "description")) {
      updates.description = validateDescription(body.description);
    }

    if (hasOwn(body, "image")) {
      updates.image = validateImage(body.image);
    }

    if (hasOwn(body, "categoryId")) {
      updates.categoryId = await validateCategoryId(body.categoryId);
    }

    if (hasOwn(body, "pricePerPerson")) {
      updates.pricePerPerson = validatePrice(body.pricePerPerson);
    }

    const hasMinGuests = hasOwn(body, "minGuests");
    const hasMaxGuests = hasOwn(body, "maxGuests");

    if (hasMinGuests || hasMaxGuests) {
      const existingPackage = await getPackageById(id);

      if (!existingPackage) {
        return res.status(404).send({
          success: false,
          message: "Package not found!",
        });
      }

      const nextMin = hasMinGuests
        ? validateGuestCount(body.minGuests, "Minimum guests")
        : Number(existingPackage.minGuests);
      const nextMax = hasMaxGuests
        ? validateGuestCount(body.maxGuests, "Maximum guests")
        : Number(existingPackage.maxGuests);

      if (!Number.isInteger(nextMin) || nextMin < 1) {
        throw new AppError(
          "Minimum guests must be a whole number of at least 1!",
          400
        );
      }

      if (!Number.isInteger(nextMax) || nextMax < 1) {
        throw new AppError(
          "Maximum guests must be a whole number of at least 1!",
          400
        );
      }

      if (nextMax < nextMin) {
        throw new AppError(
          "Maximum guests must be greater than or equal to minimum guests!",
          400
        );
      }

      if (hasMinGuests) updates.minGuests = nextMin;
      if (hasMaxGuests) updates.maxGuests = nextMax;
    }

    if (hasOwn(body, "menuItems")) {
      if (!Array.isArray(body.menuItems)) {
        throw new AppError("Menu items must be a list of dishes!", 400);
      }
      updates.menuItems = validateMenuItems(body.menuItems);
    }

    if (hasOwn(body, "isAvailable")) {
      updates.isAvailable = validateAvailability(body.isAvailable);
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError("No valid package fields were provided!", 400);
    }

    const result = await updatePackage(
      id,
      {
        ...updates,
        updatedAt: new Date(),
      },
      req.user.id
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    return res.status(200).send({
      success: true,
      message: "Package updated successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to update package right now. Please try again."
    );
  }
};

// Delete Package
export const deletePackageController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError("Invalid package ID!", 400);
    }

    const result = await deletePackage(id, req.user.id);

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    return res.status(200).send({
      success: true,
      message: "Package deleted successfully!",
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to delete package right now. Please try again."
    );
  }
};

// Get Manager Packages
export const getManagerPackagesController = async (req, res) => {
  try {
    const managerId = req.user.id;

    const packages = await getManagerPackages(managerId);

    return res.status(200).send({
      success: true,
      data: packages,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load your packages right now. Please try again."
    );
  }
};
