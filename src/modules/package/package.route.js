import express from "express";
import { createPackageController } from "./package.controller.js";

const router = express.Router();

router.post("/", createPackageController);

export default router;