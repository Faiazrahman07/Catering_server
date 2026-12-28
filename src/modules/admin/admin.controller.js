import { updateUserRole ,getAllUsers,getAdminStatistics,getAllManagers,updateManagerStatus,getManagerPackages,getManagerBookings} from "./admin.service.js";

const allowedRoles = ["Admin", "Customer", "CateringManager"];

export const updateUserRoleController = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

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

    res.status(200).send({
      success: true,
      message: "User role updated successfully!",
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const getAllUsersController = async (req, res) => {
  try {
    const users = await getAllUsers();

    res.status(200).send({
      success: true,
      totalUsers: users.length,
      data: users,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};
export const getAdminStatisticsController = async (req, res) => {
  try {
    const statistics = await getAdminStatistics();

    res.status(200).send({
      success: true,
      data: statistics,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};
export const getAllManagersController = async (req, res) => {
  try {
    const result = await getAllManagers();

    res.status(200).send({
      success: true,
      totalManagers: result.length,
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const updateManagerStatusController = async (req, res) => {
  try {
    const { isActive } = req.body;
    const { id } = req.params;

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

    res.status(200).send({
      success: true,
      message: `Manager account ${
        isActive ? "activated" : "deactivated"
      } successfully!`,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};
export const getManagerPackagesController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await getManagerPackages(id);

    res.status(200).send({
      success: true,
      totalPackages: result.length,
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const getManagerBookingsController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await getManagerBookings(id);

    res.status(200).send({
      success: true,
      totalBookings: result.length,
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};