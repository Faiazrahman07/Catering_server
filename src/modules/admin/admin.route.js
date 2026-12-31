import express from "express";
import { updateUserRoleController ,getAllUsersController,getAdminStatisticsController ,getAllManagersController,updateManagerStatusController,getManagerPackagesController ,getManagerBookingsController,searchCustomersController,getCustomerDetailsController,getPopularPackagesController,getMonthlyRevenueController,getBookingStatusDistributionController,getManagerBookingStatisticsController,getCompletedAwaitingPaymentController} from "./admin.controller.js";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();
router.get(
  "/customers/search",
  authenticateUser,
  authorizeRoles("Admin"),
  searchCustomersController
);
router.get(
  "/customers/:id",
  authenticateUser,
  authorizeRoles("Admin"),
  getCustomerDetailsController
);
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
router.get(
  "/analytics/monthly-revenue",
  authenticateUser,
  authorizeRoles("Admin"),
  getMonthlyRevenueController
);
router.get(
  "/analytics/booking-status",
  authenticateUser,
  authorizeRoles("Admin"),
  getBookingStatusDistributionController
);
router.get(
  "/analytics/popular-packages",
  authenticateUser,
  authorizeRoles("Admin"),
  getPopularPackagesController
);

router.get(
  "/analytics/manager-bookings",
  authenticateUser,
  authorizeRoles("Admin"),
  getManagerBookingStatisticsController
);
router.get(
  "/analytics/awaiting-payments",
  authenticateUser,
  authorizeRoles("Admin"),
  getCompletedAwaitingPaymentController
);
export default router;