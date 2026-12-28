import express from "express";
import { updateUserRoleController ,getAllUsersController,getAdminStatisticsController } from "./admin.controller.js";
import { authenticateUser } from "../auth/auth.middleware.js";
import { authorizeRoles } from "../auth/role.middleware.js";

const router = express.Router();

router.patch(
  "/users/:id/role",
  authenticateUser,
  authorizeRoles("Admin"),
  updateUserRoleController
);
router.get(
  "/users",
  authenticateUser,
  authorizeRoles("Admin"),
  getAllUsersController
);
router.get(
  "/statistics",
  authenticateUser,
  authorizeRoles("Admin"),
  getAdminStatisticsController
);
export default router;