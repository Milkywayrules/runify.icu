import { z } from "zod";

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
    BOOTSTRAP_SUPER_ADMIN_EMAIL: z.union([z.email(), z.literal("")]).optional(),
  })
  .superRefine((env, ctx) => {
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
