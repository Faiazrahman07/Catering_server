import { createPackage } from "./package.service.js";

export const createPackageController = async (req, res) => {
  try {
    const packageData = req.body;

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