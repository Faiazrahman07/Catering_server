import { fromNodeHeaders } from "better-auth/node";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getAuth } from "../modules/auth/auth.config.js";


const AUTH_URL = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");

if (!AUTH_URL) {
  throw new Error("BETTER_AUTH_URL is not configured!");
}

const JWKS = createRemoteJWKSet(
  new URL(`${AUTH_URL}/api/auth/jwks`)
);


export const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader) {
      const [scheme, token] = authHeader.split(" ");

      if (scheme !== "Bearer" || !token) {
        return res.status(401).send({
          success: false,
          message: "Invalid authorization header!",
        });
      }

      // 2. Verify JWT
      const { payload } = await jwtVerify(token, JWKS, {
        issuer: AUTH_URL,
        audience: AUTH_URL,
        algorithms: ["EdDSA"],
      });

  
      if (!payload.sub || !payload.role) {
        return res.status(401).send({
          success: false,
          message: "Invalid JWT payload!",
        });
      }

      
      req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };

      req.session = null;

      return next();
    }

    // 5. Fallback to existing BetterAuth Session
    const auth = await getAuth();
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
    console.error("Authentication Error:", error.message);

    return res.status(401).send({
      success: false,
      message: "Authentication failed!",
    });
  }
};