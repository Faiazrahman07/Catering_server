import express from "express";
import { createPackageController ,deletePackageController,getAllPackagesController,getPackageByIdController,updatePackageController,deletePackageController} from "./package.controller.js";

const router = express.Router();

router.post("/", createPackageController);
router.get("/", getAllPackagesController);
router.get("/:id", getPackageByIdController);
router.put("/:id", updatePackageController);
router.delete("/:id",deletePackageController)

export default router;