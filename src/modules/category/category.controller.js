import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "./category.service.js";

export const createCategoryController = async (req, res) => {
  try {
    const categoryData = req.body;

    const result = await createCategory(categoryData);

    res.status(201).send({
      success: true,
      message: "Category created successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to create category",
      error: error.message,
    });
  }
};


export const getAllCategoriesController = async (req, res) => {
  try {
    const result = await getAllCategories();

    res.status(200).send({
      success: true,
      message: "Categories retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to retrieve categories",
      error: error.message,
    });
  }
};

export const getCategoryByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await getCategoryById(id);

    if (!result) {
      return res.status(404).send({
        success: false,
        message: "Category not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Category retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to retrieve category",
      error: error.message,
    });
  }
};


export const updateCategoryController = async (req, res) => {
  try {
    const { id } = req.params;
    const categoryData = req.body;

    const result = await updateCategory(id, categoryData);

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Category not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Category updated successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to update category",
      error: error.message,
    });
  }
};

export const deleteCategoryController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await deleteCategory(id);

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Category not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Category deleted successfully!",
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to delete category",
      error: error.message,
    });
  }
};