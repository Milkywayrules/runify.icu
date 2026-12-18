import type { Database } from "@runify/db";
import type { Mailer } from "@runify/mailer";
import type { Logger } from "pino";
import type { Env } from "../env";

/** Everything a module needs from outside; tests pass their own. */
export interface Deps {
  env: Env;
  db: Database;
  mailer: Mailer;
  logger: Logger;
}
