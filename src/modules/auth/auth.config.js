import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { client } from "../../config/db.js";

export const auth = betterAuth({
  database: mongodbAdapter(
    client.db(process.env.DB_NAME || "caterpro"),
    { client }
  ),

  baseURL: process.env.BETTER_AUTH_URL,

  secret: process.env.BETTER_AUTH_SECRET,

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
});