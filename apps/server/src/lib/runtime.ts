import { resolve } from "node:path";
import { createDb } from "@runify/db";
import { fileMailer, smtpMailer } from "@runify/mailer";
import pino from "pino";
import { loadEnv } from "../env";
import type { Deps } from "./deps";

/** Real dependencies for the server process and the CLI scripts. */
export function createRuntime(): Deps {
  const env = loadEnv();
  const logger = pino({ name: "server", level: env.LOG_LEVEL });
  const mailer = env.SMTP_URL
    ? smtpMailer({ url: env.SMTP_URL, from: env.MAIL_FROM })
    : fileMailer(resolve(import.meta.dir, "../../../../.data/mail"));
  return { env, logger, mailer, db: createDb(env.DATABASE_URL) };
}
