import { createApp } from "./app";
import { startDispatcher } from "./lib/dispatcher";
import { createRuntime } from "./lib/runtime";
import { startReminders } from "./modules/race/schedule/reminders";

export type { App } from "./app";

if (import.meta.main) {
  const deps = createRuntime();
  const app = createApp(deps).listen(deps.env.SERVER_PORT);
  deps.logger.info({ port: deps.env.SERVER_PORT }, "server ready");

  const stopDispatcher = startDispatcher(deps);
  const stopReminders = startReminders(deps);

  const stop = async () => {
    await app.stop();
    await stopReminders();
    await stopDispatcher();
    await deps.db.close();
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
