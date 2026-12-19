import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);
const S3_REQUIRED = [
  "S3_ENDPOINT",
  "S3_BUCKET",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
] as const;

const GOOGLE = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"] as const;

const Env = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error", "silent"]).default("info"),
    PUBLIC_URL: z.url(),
    DATABASE_URL: z.string().min(1),
    SERVER_PORT: z.coerce.number().default(3101),
    NOTIFICATIONS_INTERNAL_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    INTERNAL_EVENTS_SECRET: z.string().min(32),
    SMTP_URL: z.string().optional(),
    MAIL_FROM: z.string().default("runify.icu <no-reply@runify.icu>"),
    /** Folder for uploaded files when no bucket is set; a relative path starts at the repo root. */
    STORAGE_DIR: optional.transform((value) => value ?? ".data/storage"),
    S3_ENDPOINT: z
      .union([z.url(), z.literal("")])
      .optional()
      .transform((value) => value || undefined),
    S3_BUCKET: optional,
    S3_ACCESS_KEY_ID: optional,
    S3_SECRET_ACCESS_KEY: optional,
    S3_REGION: optional.transform((value) => value ?? "auto"),
    /** Google sign-in is offered when both are set. */
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    BOOTSTRAP_SUPER_ADMIN_EMAIL: z.union([z.email(), z.literal("")]).optional(),
  })
  .superRefine((env, ctx) => {
    for (const group of [S3_REQUIRED, GOOGLE]) {
      const missing = group.filter((key) => !env[key]);
      if (missing.length === group.length) continue;
      for (const key of missing)
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: `required: set all of ${group.join(", ")}, or none of them`,
        });
    }
    if (env.NODE_ENV !== "production") return;
    if (!env.SMTP_URL) ctx.addIssue({ code: "custom", path: ["SMTP_URL"], message: "required" });
    for (const key of ["BETTER_AUTH_SECRET", "INTERNAL_EVENTS_SECRET"] as const)
      if (env[key].startsWith("dev-only"))
        ctx.addIssue({ code: "custom", path: [key], message: "still the development value" });
  });
export type Env = z.infer<typeof Env>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = Env.safeParse(source);
  if (!parsed.success) throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}
