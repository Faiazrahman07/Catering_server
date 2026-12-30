import express from "express";
import { createReviewController ,getMyReviewsController} from "./review.controller.js";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();


router.get(
  "/my-reviews",
  authenticateUser,
  authorizeRoles("Customer"),
  getMyReviewsController
);

router.post(
  "/",
  authenticateUser,
  authorizeRoles("Customer"),
  createReviewController
);

export default router;