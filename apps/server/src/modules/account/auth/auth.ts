import { account, session, user, verification } from "@runify/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { magicLink } from "better-auth/plugins/magic-link";
import { v7 as uuidv7 } from "uuid";
import type { Deps } from "../../../lib/deps";
import { readSettings } from "../../../lib/settings";
import { grantRoles } from "../rbac";

export function createAuth({ env, db, mailer, logger }: Deps) {
  /** Mail trouble is logged, never shown: an error here would reveal which addresses exist. */
  const send = (mail: Parameters<typeof mailer.send>[0]) =>
    mailer.send(mail).catch((error) => logger.error({ err: error }, "auth email failed"));

  return betterAuth({
    appName: "runify.icu",
    baseURL: env.PUBLIC_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.PUBLIC_URL],
    telemetry: { enabled: false },
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    advanced: {
      cookiePrefix: "runify",
      database: { generateId: () => uuidv7() },
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
    },
    rateLimit: { enabled: env.NODE_ENV === "production" },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user: to, url }) => {
        await send({
          to: to.email,
          subject: "Reset your runify.icu password",
          intro: "Use this button to choose a new password.",
          action: { label: "Choose a new password", url },
          outro: "The link works for one hour. If you did not ask for it, ignore this email.",
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user: to, url }) => {
        await send({
          to: to.email,
          subject: "Confirm your email for runify.icu",
          intro: "Confirm this address to finish creating your account.",
          action: { label: "Confirm email", url },
          outro: "If you did not sign up, ignore this email.",
        });
      },
    },
    plugins: [
      magicLink({
        expiresIn: 600,
        sendMagicLink: async ({ email, url }) => {
          await send({
            to: email,
            subject: "Your runify.icu sign-in link",
            intro: "Use this button to sign in.",
            action: { label: "Sign in", url },
            outro:
              "The link works once, for 10 minutes. If you did not ask for it, ignore this email.",
          });
        },
      }),
    ],
    databaseHooks: {
      user: {
        create: {
          before: async (data) => {
            if (!(await readSettings(db)).signupsEnabled)
              throw new APIError("FORBIDDEN", { message: "New sign-ups are paused" });
            // Magic-link sign-up sends no name; the hub needs something to show.
            return {
              data: { ...data, name: data.name?.trim() || data.email.split("@")[0] || "Runner" },
            };
          },
          after: async (created) => {
            await grantRoles(db, created.id, ["runner"]);
          },
        },
      },
    },
  });
}
export type Auth = ReturnType<typeof createAuth>;
