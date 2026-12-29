import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../modules/auth/auth.config.js";

export const authenticateUser = async (req, res, next) => {
  try {
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!sessionData) {
      return res.status(401).send({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    req.user = sessionData.user;
    req.session = sessionData.session;

    next();
  } catch (error) {
    res.status(401).send({
      success: false,
      message: "Authentication failed!",
    });
  }
};