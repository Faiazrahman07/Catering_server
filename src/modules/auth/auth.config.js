import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

import { client, database } from "../../config/db.js";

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

export const auth = betterAuth({
  database: mongodbAdapter(database, {
    client,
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