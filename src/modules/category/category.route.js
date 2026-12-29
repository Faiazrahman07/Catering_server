import express from "express";

import {
  createCategoryController,
  getAllCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deleteCategoryController,
} from "./category.controller.js";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();


router.get("/", getAllCategoriesController);


router.get("/:id", getCategoryByIdController);

router.post(
  "/",
  authenticateUser,
  authorizeRoles("Admin"),
  createCategoryController
);

router.put(
  "/:id",
  authenticateUser,
  authorizeRoles("Admin"),
  updateCategoryController
);

router.delete(
  "/:id",
  authenticateUser,
  authorizeRoles("Admin"),
  deleteCategoryController
);

export default router;