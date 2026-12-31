import express from "express";
import { chatWithAI } from "./ai.controller.js";

import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();

router.post(
  "/chat",
  authenticateUser,
  authorizeRoles("Customer"),
  chatWithAI
);

export default router;