import express from "express";
import { updateUserRoleController ,getAllUsersController,getAdminStatisticsController ,getAllManagersController,updateManagerStatusController} from "./admin.controller.js";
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
router.get(
  "/managers",
  authenticateUser,
  authorizeRoles("Admin"),
  getAllManagersController
);
router.patch(
  "/managers/:id/status",
  authenticateUser,
  authorizeRoles("Admin"),
  updateManagerStatusController
);
export default router;