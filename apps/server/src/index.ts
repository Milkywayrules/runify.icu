import { createApp } from "./app";
import { createRuntime } from "./lib/runtime";

export type { App } from "./app";

if (import.meta.main) {
  const deps = createRuntime();
  const app = createApp(deps).listen(deps.env.SERVER_PORT);
  deps.logger.info({ port: deps.env.SERVER_PORT }, "server ready");

  const stop = async () => {
    await app.stop();
    await deps.db.close();
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
