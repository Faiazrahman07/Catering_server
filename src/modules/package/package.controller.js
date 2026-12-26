import { createPackage ,getAllPackages,getPackageById,updatePackage,deletePackage,getManagerPackages} from "./package.service.js";

export const createPackageController = async (req, res) => {
  try {
    const packageData ={ 
      ...req.body,
    managerId: req.user.id,
    }

    const result = await createPackage(packageData);

    res.status(201).send({
      success: true,
      message: "Package created successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to create package",
      error: error.message,
    });
  }
};
export const getAllPackagesController = async (req, res) => {
  try {
    const result = await getAllPackages();

    res.status(200).send({
      success: true,
      message: "Packages retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to retrieve packages",
      error: error.message,
    });
  }
};

export const getPackageByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await getPackageById(id);

    if (!result) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Package retrieved successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to retrieve package",
      error: error.message,
    });
  }
};
// Update Package Controller
export const updatePackageController = async (req, res) => {
  try {
    const { id } = req.params;
    const { managerId, ...packageData } = req.body;

    const result = await updatePackage(id, packageData,
  req.user.id);

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Package updated successfully!",
      data: result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to update package",
      error: error.message,
    });
  }
};

export const deletePackageController = async (req, res) => {
  try {
    const { id } = req.params;

  const result = await deletePackage(id, req.user.id);

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Package not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Package deleted successfully!",
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to delete package",
      error: error.message,
    });
  }
};

export const getManagerPackagesController = async (req, res) => {
  try {
    const managerId = req.user.id;

    const packages = await getManagerPackages(managerId);

    res.status(200).send({
      success: true,
      data: packages,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};