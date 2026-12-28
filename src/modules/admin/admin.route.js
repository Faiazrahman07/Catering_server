import express from "express";
import { updateUserRoleController ,getAllUsersController,getAdminStatisticsController ,getAllManagersController,updateManagerStatusController,getManagerPackagesController ,getManagerBookingsController} from "./admin.controller.js";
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
router.get(
  "/managers/:id/packages",
  authenticateUser,
  authorizeRoles("Admin"),
  getManagerPackagesController
);

router.get(
  "/managers/:id/bookings",
  authenticateUser,
  authorizeRoles("Admin"),
  getManagerBookingsController
);
export default router;