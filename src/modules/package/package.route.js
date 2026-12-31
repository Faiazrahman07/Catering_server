import express from "express";

import {
  createPackageController,
  deletePackageController,
  getAllPackagesController,
  getPackageByIdController,
  updatePackageController,
  getManagerPackagesController,
} from "./package.controller.js";

import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();


router.post(
  "/",
  authenticateUser,
  authorizeRoles("CateringManager"),
  createPackageController
);


router.get("/", getAllPackagesController);

router.get(
  "/manager-packages",
  authenticateUser,
  authorizeRoles("CateringManager"),
  getManagerPackagesController
);


router.get("/:id", getPackageByIdController);


router.put(
  "/:id",
  authenticateUser,
  authorizeRoles("CateringManager"),
  updatePackageController
);

router.delete(
  "/:id",
  authenticateUser,
  authorizeRoles("CateringManager"),
  deletePackageController
);

export default router;