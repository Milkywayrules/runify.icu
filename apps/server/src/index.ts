import { createApp } from "./app";
import { startDispatcher } from "./lib/dispatcher";
import { createRuntime } from "./lib/runtime";
import { startRacePasses } from "./modules/race/passes";

/** Above MAX_FILE_BYTES, so a file that is a little too large still gets a proper answer. */
const MAX_BODY_BYTES = 16 * 1024 * 1024;

export type { App } from "./app";

if (import.meta.main) {
  const deps = createRuntime();
  const app = createApp(deps).listen({
    port: deps.env.SERVER_PORT,
    maxRequestBodySize: MAX_BODY_BYTES,
  });
  deps.logger.info(
    { port: deps.env.SERVER_PORT, storage: deps.env.S3_BUCKET ? "s3" : "disk" },
    "server ready",
  );

  const stopDispatcher = startDispatcher(deps);
  const stopPasses = startRacePasses(deps);

  const stop = async () => {
    await app.stop();
    await stopPasses();
    await stopDispatcher();
    await deps.db.close();
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
