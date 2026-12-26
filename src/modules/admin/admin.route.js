import express from "express";
import { updateUserRoleController ,getAllUsersController } from "./admin.controller.js";
import { authenticateUser } from "../auth/auth.middleware.js";
import { authorizeRoles } from "../auth/role.middleware.js";

const router = express.Router();

router.patch(
  "/users/:id/role",
  authenticateUser,
  authorizeRoles("Admin"),
  updateUserRoleController
);
// Get All Users
router.get(
  "/users",
  authenticateUser,
  authorizeRoles("Admin"),
  getAllUsersController
);
export default router;