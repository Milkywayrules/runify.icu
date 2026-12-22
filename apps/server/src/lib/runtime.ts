import { resolve } from "node:path";
import { createDb } from "@runify/db";
import { fileMailer, smtpMailer } from "@runify/mailer";
import { diskStorage, type Storage, s3Storage } from "@runify/storage";
import pino from "pino";
import { type Env, loadEnv } from "../env";
import type { Deps } from "./deps";

const ROOT = resolve(import.meta.dir, "../../../..");

function storageFor(env: Env): Storage {
  const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_REGION } = env;
  // loadEnv refuses a half-set bucket, so this is all or nothing.
  if (S3_ENDPOINT && S3_BUCKET && S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY)
    return s3Storage({
      endpoint: S3_ENDPOINT,
      bucket: S3_BUCKET,
      accessKeyId: S3_ACCESS_KEY_ID,
      secretAccessKey: S3_SECRET_ACCESS_KEY,
      region: S3_REGION,
    });
  return diskStorage(resolve(ROOT, env.STORAGE_DIR));
}

/** Real dependencies for the server process and the CLI scripts. */
export function createRuntime(): Deps {
  const env = loadEnv();
  const logger = pino({ name: "server", level: env.LOG_LEVEL });
  const mailer = env.SMTP_URL
    ? smtpMailer({ url: env.SMTP_URL, from: env.MAIL_FROM })
    : fileMailer(resolve(ROOT, ".data/mail"));
  return { env, logger, mailer, storage: storageFor(env), db: createDb(env.DATABASE_URL) };
}
