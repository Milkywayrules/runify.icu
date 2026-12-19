import type { Deps } from "../../lib/deps";
import { startPass } from "../../lib/pass";
import { runStorageCleanup } from "./files/cleanup";
import { runAfterRaceSteps } from "./schedule/after-race";
import { sendDueRegistrationAlerts } from "./schedule/registration-alerts";
import { sendDueReminders } from "./schedule/reminders";

/** Everything the race features do on a timer (AD-14). Returns one stop for all of them. */
export function startRacePasses(deps: Pick<Deps, "db" | "storage" | "logger">) {
  const { db, storage, logger } = deps;
  const stops = [
    startPass(deps, "race reminders", () => sendDueReminders(db)),
    startPass(deps, "registration alerts", () => sendDueRegistrationAlerts(db)),
    startPass(deps, "after the race", () => runAfterRaceSteps(db)),
    startPass(deps, "storage cleanup", async () => {
      const { deleted, failures } = await runStorageCleanup(db, storage);
      for (const failure of failures) logger.error(failure, "stored file not deleted");
      return deleted;
    }),
  ];
  return async () => {
    await Promise.all(stops.map((stop) => stop()));
  };
}
