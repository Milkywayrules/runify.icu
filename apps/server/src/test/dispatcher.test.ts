import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { eventOutbox } from "@runify/db";
import { INGEST_PATH } from "@runify/events";
import { eq } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { backoffMs, dispatchOnce, startDispatcher } from "../lib/dispatcher";
import { createHarness } from "./harness";

const h = createHarness();
afterAll(() => h.close());
beforeEach(() => h.reset());

const envelope = (eventId: string) => ({
  eventId,
  type: "catalog.event_edition.updated",
  version: 1,
  occurredAt: new Date().toISOString(),
  actorUserId: uuidv7(),
  affectedUserIds: [uuidv7()],
  payload: { editionId: uuidv7(), editionTitle: "Race X", editionSlug: "race-x", changes: [] },
});
async function enqueue(...ids: string[]) {
  await h.db
    .insert(eventOutbox)
    .values(
      ids.map((id) => ({ id, type: "catalog.event_edition.updated", envelope: envelope(id) })),
    );
}
const row = async (id: string) =>
  (await h.db.select().from(eventOutbox).where(eq(eventOutbox.id, id)))[0];
const ok = (async () => new Response('{"ok":true}')) as unknown as typeof fetch;

describe("dispatcher", () => {
  test("delivers with the bearer secret and does not resend", async () => {
    const id = uuidv7();
    await enqueue(id);
    const calls: { url: string; auth: string | null }[] = [];
    const fetcher = (async (url: string, init: RequestInit) => {
      calls.push({ url, auth: new Headers(init.headers).get("authorization") });
      return new Response('{"ok":true}');
    }) as unknown as typeof fetch;

    expect(await dispatchOnce(h, fetcher)).toBe(1);
    expect(await dispatchOnce(h, fetcher)).toBe(0);
    expect(calls).toEqual([
      {
        url: h.env.NOTIFICATIONS_INTERNAL_URL + INGEST_PATH,
        auth: `Bearer ${h.env.INTERNAL_EVENTS_SECRET}`,
      },
    ]);
    expect((await row(id))?.deliveredAt).not.toBeNull();
  });

  test("backs off during an outage, then delivers once it is over", async () => {
    const id = uuidv7();
    await enqueue(id);
    const down = (async () => {
      throw new Error("connect refused");
    }) as unknown as typeof fetch;

    expect(await dispatchOnce(h, down)).toBe(0);
    const failed = await row(id);
    expect(failed?.attempts).toBe(1);
    expect(failed?.lastError).toContain("connect refused");
    expect(failed?.deliveredAt).toBeNull();

    // Not due yet: nothing is sent.
    expect(await dispatchOnce(h, ok)).toBe(0);
    await h.db.update(eventOutbox).set({ nextAttemptAt: new Date() }).where(eq(eventOutbox.id, id));
    expect(await dispatchOnce(h, ok)).toBe(1);
  });

  test("a bad event does not block the others", async () => {
    const [bad, good] = [uuidv7(), uuidv7()];
    await enqueue(bad, good);
    const fetcher = (async (_url: string, init: RequestInit) =>
      JSON.parse(String(init.body)).eventId === bad
        ? new Response("nope", { status: 400 })
        : new Response('{"ok":true}')) as unknown as typeof fetch;

    expect(await dispatchOnce(h, fetcher)).toBe(1);
    expect((await row(good))?.deliveredAt).not.toBeNull();
    expect((await row(bad))?.attempts).toBe(1);
  });

  test("backoff doubles from 2 s and caps at 10 min", () => {
    expect([1, 2, 3].map(backoffMs)).toEqual([2000, 4000, 8000]);
    expect(backoffMs(50)).toBe(600_000);
  });

  test("stop waits for the running pass", async () => {
    const stop = startDispatcher(h, { intervalMs: 10 });
    await stop();
    await stop();
  });
});
