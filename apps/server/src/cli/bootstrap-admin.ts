import { createRuntime } from "../lib/runtime";
import { bootstrapSuperAdmin } from "../modules/account/bootstrap";

const { env, db, logger } = createRuntime();
if (!env.BOOTSTRAP_SUPER_ADMIN_EMAIL) {
  logger.warn("BOOTSTRAP_SUPER_ADMIN_EMAIL is empty; nothing to do");
} else {
  logger.info(
    { result: await bootstrapSuperAdmin(db, env.BOOTSTRAP_SUPER_ADMIN_EMAIL) },
    "bootstrap",
  );
}
await db.close();
