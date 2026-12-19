import { eventOutbox } from "@runify/db";
import { INGEST_PATH } from "@runify/events";
import { and, eq, inArray, isNull, lte, sql } from "drizzle-orm";
import type { Deps } from "./deps";

const BATCH = 20;
const LEASE_MS = 120_000;
const SEND_TIMEOUT_MS = 5_000;
const BACKOFF_BASE_MS = 2_000;
const BACKOFF_CAP_MS = 10 * 60_000;

type DispatcherDeps = Pick<Deps, "env" | "db" | "logger">;

export const backoffMs = (attempts: number) =>
  Math.min(BACKOFF_BASE_MS * 2 ** Math.max(0, attempts - 1), BACKOFF_CAP_MS);

/** One pass over due events. Returns how many were delivered. */
export async function dispatchOnce(
  { env, db, logger }: DispatcherDeps,
  fetcher: typeof fetch = fetch,
): Promise<number> {
  // Lease the batch by pushing next_attempt_at forward, so no transaction stays open while sending.
  const due = await db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(eventOutbox)
      .where(and(isNull(eventOutbox.deliveredAt), lte(eventOutbox.nextAttemptAt, sql`now()`)))
      .orderBy(eventOutbox.createdAt)
      .limit(BATCH)
      .for("update", { skipLocked: true });
    if (rows.length > 0)
      await tx
        .update(eventOutbox)
        .set({ nextAttemptAt: new Date(Date.now() + LEASE_MS) })
        .where(
          inArray(
            eventOutbox.id,
            rows.map((r) => r.id),
          ),
        );
    return rows;
  });

  let delivered = 0;
  for (const row of due) {
    try {
      const response = await fetcher(env.NOTIFICATIONS_INTERNAL_URL + INGEST_PATH, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${env.INTERNAL_EVENTS_SECRET}`,
        },
        body: JSON.stringify(row.envelope),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`notifications answered ${response.status}`);
      await db
        .update(eventOutbox)
        .set({ deliveredAt: new Date(), lastError: null })
        .where(eq(eventOutbox.id, row.id));
      delivered++;
    } catch (error) {
      const attempts = row.attempts + 1;
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 500);
      logger.warn({ eventId: row.id, attempts, err: message }, "event delivery failed");
      await db
        .update(eventOutbox)
        .set({
          attempts,
          lastError: message,
          nextAttemptAt: new Date(Date.now() + backoffMs(attempts)),
        })
        .where(eq(eventOutbox.id, row.id))
        .catch((e) => logger.error({ err: e }, "could not record delivery failure"));
    }
  }
  return delivered;
}

/** Polls the outbox until stopped. Passes never overlap; stop() waits for the one in flight. */
export function startDispatcher(deps: DispatcherDeps, { intervalMs = 2000 } = {}) {
  let running: Promise<unknown> = Promise.resolve();
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tick = () => {
    if (stopped) return;
    running = dispatchOnce(deps)
      .catch((err) => deps.logger.error({ err }, "dispatcher pass failed"))
      .finally(() => {
        if (!stopped) timer = setTimeout(tick, intervalMs);
      });
  };
  tick();

  return async function stop() {
    stopped = true;
    clearTimeout(timer);
    await running;
  };
}
