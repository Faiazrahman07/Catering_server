import express from "express";
import { updateUserRoleController } from "./admin.controller.js";
import { authenticateUser } from "../auth/auth.middleware.js";
import { authorizeRoles } from "../auth/role.middleware.js";

const router = express.Router();

router.patch(
  "/users/:id/role",
  authenticateUser,
  authorizeRoles("Admin"),
  updateUserRoleController
);

export default router;