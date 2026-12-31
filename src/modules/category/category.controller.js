import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "./category.service.js";
import {
  AppError,
  handleControllerError,
  isValidObjectId,
} from "../../utils/http.js";

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

const validateName = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError("Category name is required!", 400);
  }

  const trimmed = value.trim();

  if (trimmed.length < 2 || trimmed.length > 100) {
    throw new AppError(
      "Category name must be between 2 and 100 characters!",
      400
    );
  }

  return trimmed;
};

const validateDescription = (value) => {
  if (value === undefined || value === null) return "";

  if (typeof value !== "string") {
    throw new AppError("Category description must be text!", 400);
  }

  const trimmed = value.trim();

  if (trimmed.length > 500) {
    throw new AppError(
      "Category description must be 500 characters or fewer!",
      400
    );
  }

  return trimmed;
};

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

export const createCategoryController = async (req, res) => {
  try {
    const body = req.body || {};

    if (body.name === undefined) {
      throw new AppError("Category name is required!", 400);
    }

    const categoryData = {
      name: validateName(body.name),
      description: validateDescription(body.description),
      image: validateImage(body.image),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await createCategory(categoryData);

    return res.status(201).send({
      success: true,
      message: "Category created successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to create category right now. Please try again."
    );
  }
};

export const getAllCategoriesController = async (req, res) => {
  try {
    const result = await getAllCategories();

    return res.status(200).send({
      success: true,
      message: "Categories retrieved successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to retrieve categories right now. Please try again."
    );
  }
};

export const getCategoryByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError("Invalid category ID!", 400);
    }

    const result = await getCategoryById(id);

    if (!result) {
      return res.status(404).send({
        success: false,
        message: "Category not found!",
      });
    }

    return res.status(200).send({
      success: true,
      message: "Category retrieved successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to retrieve category right now. Please try again."
    );
  }
};

export const updateCategoryController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError("Invalid category ID!", 400);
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

    if (Object.keys(updates).length === 0) {
      throw new AppError("No valid category fields were provided!", 400);
    }

    const result = await updateCategory(id, {
      ...updates,
      updatedAt: new Date(),
    });

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Category not found!",
      });
    }

    return res.status(200).send({
      success: true,
      message: "Category updated successfully!",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to update category right now. Please try again."
    );
  }
};

export const deleteCategoryController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError("Invalid category ID!", 400);
    }

    const result = await deleteCategory(id);

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Category not found!",
      });
    }

    return res.status(200).send({
      success: true,
      message: "Category deleted successfully!",
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to delete category right now. Please try again."
    );
  }
};
