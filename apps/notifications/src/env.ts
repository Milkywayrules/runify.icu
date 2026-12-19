import { z } from "zod";

const Env = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error", "silent"]).default("info"),
    DATABASE_URL: z.string().min(1),
    NOTIFICATIONS_PORT: z.coerce.number().default(3102),
    SERVER_INTERNAL_URL: z.url(),
    INTERNAL_EVENTS_SECRET: z.string().min(32),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && env.INTERNAL_EVENTS_SECRET.startsWith("dev-only"))
      ctx.addIssue({
        code: "custom",
        path: ["INTERNAL_EVENTS_SECRET"],
        message: "still the development value",
      });
  });
export type Env = z.infer<typeof Env>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = Env.safeParse(source);
  if (!parsed.success) throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}
