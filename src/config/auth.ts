import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

import { authDb } from "./db.js";
import { env } from "./env.js";

export const createAuth = () => {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,

    trustedOrigins: env.CLIENT_URLS,

    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
      },
    },

    database: mongodbAdapter(authDb),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },

    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID || "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      },
    },

    user: {
      modelName: "users",

      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: false,
        },

        phone: {
          type: "string",
          required: false,
          input: true,
        },

        district: {
          type: "string",
          required: false,
          input: true,
        },

        address: {
          type: "string",
          required: false,
          input: true,
        },

        farmName: {
          type: "string",
          required: false,
          input: true,
        },

        isVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },

    plugins: [
      jwt({
        jwt: {
          definePayload: ({ user }) => ({
            email: user.email,
            name: user.name,
            role: user.role,
            isVerified: user.isVerified,
            farmName: user.farmName,
          }),
        },
      }),
    ],
  });
};
