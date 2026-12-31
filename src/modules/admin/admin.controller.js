import {
  updateUserRole,
  getAllUsers,
  getAdminStatistics,
  getAllManagers,
  updateManagerStatus,
  getManagerPackages,
  getManagerBookings,
  searchCustomers,
  getCustomerDetails,
  getMonthlyRevenue,
  getPopularPackages,
  getManagerBookingStatistics,
  getBookingStatusDistribution,
  getCompletedAwaitingPaymentBookings,
} from "./admin.service.js";
import { AppError, handleControllerError } from "../../utils/http.js";

const allowedRoles = ["Admin", "Customer", "CateringManager"];

const requireUserId = (id, label = "User") => {
  if (typeof id !== "string" || !id.trim()) {
    throw new AppError(`${label} ID is required!`, 400);
  }

  return id;
};

export const updateUserRoleController = async (req, res) => {
  try {
    const id = requireUserId(req.params.id);
    const { role } = req.body || {};

    if (!allowedRoles.includes(role)) {
      return res.status(400).send({
        success: false,
        message: "Invalid role!",
      });
    }

    if (id === req.user.id) {
      return res.status(400).send({
        success: false,
        message: "You cannot change your own role!",
      });
    }

    const result = await updateUserRole(id, role);

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "User not found!",
      });
    }

    return res.status(200).send({
      success: true,
      message: "User role updated successfully!",
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to update user role right now. Please try again."
    );
  }
};

export const getAllUsersController = async (req, res) => {
  try {
    const users = await getAllUsers();

    return res.status(200).send({
      success: true,
      totalUsers: users.length,
      data: users,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load users right now. Please try again."
    );
  }
};

export const getAdminStatisticsController = async (req, res) => {
  try {
    const statistics = await getAdminStatistics();

    return res.status(200).send({
      success: true,
      data: statistics,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load admin statistics right now. Please try again."
    );
  }
};

export const getAllManagersController = async (req, res) => {
  try {
    const result = await getAllManagers();

    return res.status(200).send({
      success: true,
      totalManagers: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load managers right now. Please try again."
    );
  }
};

export const updateManagerStatusController = async (req, res) => {
  try {
    const { isActive } = req.body || {};
    const id = requireUserId(req.params.id, "Manager");

    if (typeof isActive !== "boolean") {
      return res.status(400).send({
        success: false,
        message: "isActive must be true or false!",
      });
    }

    const result = await updateManagerStatus(id, isActive);

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Manager not found!",
      });
    }

    return res.status(200).send({
      success: true,
      message: `Manager account ${
        isActive ? "activated" : "deactivated"
      } successfully!`,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to update manager status right now. Please try again."
    );
  }
};

export const getManagerPackagesController = async (req, res) => {
  try {
    const id = requireUserId(req.params.id, "Manager");
    const result = await getManagerPackages(id);

    return res.status(200).send({
      success: true,
      totalPackages: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load manager packages right now. Please try again."
    );
  }
};

export const getManagerBookingsController = async (req, res) => {
  try {
    const id = requireUserId(req.params.id, "Manager");
    const result = await getManagerBookings(id);

    return res.status(200).send({
      success: true,
      totalBookings: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load manager bookings right now. Please try again."
    );
  }
};

export const searchCustomersController = async (req, res) => {
  try {
    const { search } = req.query;

    if (search !== undefined && typeof search !== "string") {
      throw new AppError("Search query must be text!", 400);
    }

    const result = await searchCustomers(search || "");

    return res.status(200).send({
      success: true,
      totalCustomers: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to search customers right now. Please try again."
    );
  }
};

export const getCustomerDetailsController = async (req, res) => {
  try {
    const id = requireUserId(req.params.id, "Customer");
    const result = await getCustomerDetails(id);

    if (!result) {
      return res.status(404).send({
        success: false,
        message: "Customer not found!",
      });
    }

    return res.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load customer details right now. Please try again."
    );
  }
};

export const getMonthlyRevenueController = async (req, res) => {
  try {
    const result = await getMonthlyRevenue();

    return res.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load revenue analytics right now. Please try again."
    );
  }
};

export const getBookingStatusDistributionController = async (req, res) => {
  try {
    const result = await getBookingStatusDistribution();

    return res.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load booking analytics right now. Please try again."
    );
  }
};

export const getPopularPackagesController = async (req, res) => {
  try {
    const result = await getPopularPackages();

    return res.status(200).send({
      success: true,
      totalPackages: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load package analytics right now. Please try again."
    );
  }
};

export const getManagerBookingStatisticsController = async (req, res) => {
  try {
    const result = await getManagerBookingStatistics();

    return res.status(200).send({
      success: true,
      totalManagers: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load manager analytics right now. Please try again."
    );
  }
};

export const getCompletedAwaitingPaymentController = async (req, res) => {
  try {
    const result = await getCompletedAwaitingPaymentBookings();

    return res.status(200).send({
      success: true,
      totalBookings: result.length,
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to load completed bookings awaiting payment right now. Please try again."
    );
  }
};
