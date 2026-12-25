import express from "express";

import {
  createCategoryController,
  getAllCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deleteCategoryController,
} from "./category.controller.js";

const router = express.Router();

router.post("/", createCategoryController);


router.get("/", getAllCategoriesController);


router.get("/:id", getCategoryByIdController);


router.put("/:id", updateCategoryController);


router.delete("/:id", deleteCategoryController);

export default router;