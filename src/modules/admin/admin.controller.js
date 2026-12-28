import { updateUserRole ,getAllUsers,getAdminStatistics} from "./admin.service.js";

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