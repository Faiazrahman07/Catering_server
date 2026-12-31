import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

import {
  ensureMongoConnection,
  mongoClientProxy,
  mongoDatabaseProxy,
} from "../../config/db.js";

const normalizeOrigin = (value) =>
  typeof value === "string" ? value.trim().replace(/\/+$/, "") : "";

const trustedOrigins = Array.from(
  new Set(
    [
      process.env.FRONTEND_URL,
      process.env.CLIENT_URL,
      "https://catering-client.vercel.app",
      "http://localhost:3000",
    ]
      .map(normalizeOrigin)
      .filter(Boolean)
  )
);

const baseURL = normalizeOrigin(process.env.BETTER_AUTH_URL);
const useCrossSiteCookies =
  process.env.NODE_ENV === "production" ||
  (baseURL !== "" && baseURL.startsWith("https://"));

let authInstance = null;
let authInitPromise = null;

const createAuth = () =>
  betterAuth({
    database: mongodbAdapter(mongoDatabaseProxy, {
      client: mongoClientProxy,
    }),

    trustedOrigins,

    baseURL,

    secret: process.env.BETTER_AUTH_SECRET,

    advanced: {
      defaultCookieAttributes: {
        httpOnly: true,
        path: "/",
        sameSite: useCrossSiteCookies ? "none" : "lax",
        secure: useCrossSiteCookies,
      },
    },

    emailAndPassword: {
      enabled: true,
    },

    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "Customer",
          input: false,
        },
      },
    },

    plugins: [
      jwt({
        jwt: {
          definePayload: ({ user }) => ({
            id: user.id,
            email: user.email,
            role: user.role,
          }),
        },
      }),
    ],
  });

export const getAuth = async () => {
  if (authInstance) {
    return authInstance;
  }

  if (!authInitPromise) {
    authInitPromise = (async () => {
      await ensureMongoConnection();
      authInstance = createAuth();
      return authInstance;
    })().finally(() => {
      authInitPromise = null;
    });
  }

  return authInitPromise;
};