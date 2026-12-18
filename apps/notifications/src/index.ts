import pino from "pino";
import { createApp } from "./app";
import { createDb } from "./db";
import { loadEnv } from "./env";
import { httpSessionResolver } from "./lib";

export type { App } from "./app";

if (import.meta.main) {
  const env = loadEnv();
  const logger = pino({ name: "notifications", level: env.LOG_LEVEL });
  const db = createDb(env.DATABASE_URL);
  const resolveSession = httpSessionResolver(env.SERVER_INTERNAL_URL);
  const app = createApp({ env, db, logger, resolveSession }).listen(env.NOTIFICATIONS_PORT);
  logger.info({ port: env.NOTIFICATIONS_PORT }, "notifications ready");

  const stop = async () => {
    await app.stop();
    await db.close();
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
