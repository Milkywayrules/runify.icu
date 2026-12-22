import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { type DomainEvent, EVENT_STATUS_FIELD, INGEST_PATH } from "@runify/events";
import { sql } from "drizzle-orm";
import pino from "pino";
import { v7 as uuidv7 } from "uuid";
import { createApp } from "../app";
import { createDb } from "../db";
import { loadEnv } from "../env";
import { AppError, sessionUnavailable } from "../lib";
import { render, topicOf } from "../templates";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Run through `bun run test` so TEST_DATABASE_URL is set");
const SECRET = "test-events-secret-test-events-secret";
const ORIGIN = "http://localhost";
const db = createDb(url, { max: 3 });
const env = loadEnv({
  NODE_ENV: "test",
  DATABASE_URL: url,
  SERVER_INTERNAL_URL: "http://127.0.0.1:1",
  INTERNAL_EVENTS_SECRET: SECRET,
});

// Cookie "u=<id>" signs in as that id; "down" simulates the session service being unreachable.
const resolveSession = async (cookie: string) => {
  if (cookie === "down") throw sessionUnavailable();
  const id = /u=([\w-]+)/.exec(cookie)?.[1];
  return id ? { userId: id } : null;
};
const app = createApp({ env, db, logger: pino({ level: "silent" }), resolveSession });

afterAll(() => db.close());
beforeEach(() => db.execute(sql`truncate notify.inbox_item`));

async function call(
  method: string,
  path: string,
  opts: { body?: unknown; cookie?: string; auth?: string } = {},
) {
  const response = await app.handle(
    new Request(ORIGIN + path, {
      method,
      headers: {
        ...(opts.cookie ? { cookie: opts.cookie } : {}),
        ...(opts.auth ? { authorization: opts.auth } : {}),
        ...(opts.body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    }),
  );
  // biome-ignore lint/suspicious/noExplicitAny: test helper reads loose JSON
  return { status: response.status, body: (await response.json()) as any };
}

const edition = (userIds: string[], over: Partial<DomainEvent> = {}): DomainEvent =>
  ({
    eventId: uuidv7(),
    type: "catalog.event_edition.updated",
    version: 1,
    occurredAt: "2027-01-01T10:00:00.000Z",
    actorUserId: uuidv7(),
    affectedUserIds: userIds,
    payload: {
      editionId: uuidv7(),
      editionTitle: "Bromo Marathon",
      editionSlug: "bromo-marathon",
      changes: [{ field: "Start date", before: "2027-04-18", after: "2027-05-02" }],
    },
    ...over,
  }) as DomainEvent;
const ingest = (event: unknown, auth = `Bearer ${SECRET}`) =>
  call("POST", INGEST_PATH, { body: event, auth });
const list = (user: string, query = "") =>
  call("GET", `/notify/api/inbox${query}`, { cookie: `u=${user}` });

describe("ingest", () => {
  test("creates one row per user and replays idempotently", async () => {
    const [a, b] = [uuidv7(), uuidv7()];
    const event = edition([a, b]);
    expect((await ingest(event)).body).toEqual({ ok: true });
    await ingest(event);
    const mine = await list(a);
    expect(mine.body.total).toBe(1);
    expect(mine.body.items[0]).toMatchObject({
      title: "Bromo Marathon changed",
      lines: ["Start date: 2027-04-18 → 2027-05-02"],
      href: "/my-races",
      readAt: null,
    });
    expect((await list(b)).body.total).toBe(1);
  });

  test("rejects a wrong secret and an invalid event", async () => {
    expect((await ingest(edition([uuidv7()]), "Bearer wrong")).status).toBe(401);
    expect((await call("POST", INGEST_PATH, { body: edition([uuidv7()]) })).status).toBe(401);
    expect((await ingest({ type: "nope" })).status).toBe(400);
  });
});

describe("inbox api", () => {
  test("needs a session, and a down session service is 503 not 401", async () => {
    expect((await call("GET", "/notify/api/inbox")).status).toBe(401);
    expect((await call("GET", "/notify/api/inbox", { cookie: "x=1" })).status).toBe(401);
    const down = await call("GET", "/notify/api/inbox", { cookie: "down" });
    expect(down.status).toBe(503);
    expect(down.body.error.code).toBe("internal");
  });

  test("read state, unread count, unread-only and ownership", async () => {
    const [a, b] = [uuidv7(), uuidv7()];
    await ingest(edition([a, b], { occurredAt: "2027-01-01T10:00:00.000Z" }));
    await ingest(edition([a], { occurredAt: "2027-01-02T10:00:00.000Z" }));
    const items = (await list(a)).body.items;
    expect(items).toHaveLength(2);
    expect(items[0].createdAt > items[1].createdAt).toBe(true);
    const count = () => call("GET", "/notify/api/inbox/unread-count", { cookie: `u=${a}` });
    expect((await count()).body).toEqual({ count: 2 });

    const theirs = (await list(b)).body.items[0].id;
    expect(
      (await call("POST", `/notify/api/inbox/${theirs}/read`, { cookie: `u=${a}` })).status,
    ).toBe(404);
    expect(
      (await call("POST", "/notify/api/inbox/not-a-uuid/read", { cookie: `u=${a}` })).status,
    ).toBe(404);

    const read = await call("POST", `/notify/api/inbox/${items[0].id}/read`, { cookie: `u=${a}` });
    expect(read.body.readAt).not.toBeNull();
    expect((await count()).body.count).toBe(1);
    expect((await list(a, "?unreadOnly=true")).body.items.map((i: { id: string }) => i.id)).toEqual(
      [items[1].id],
    );

    await call("POST", "/notify/api/inbox/read-all", { cookie: `u=${a}` });
    expect((await count()).body.count).toBe(0);
    expect(
      (await call("GET", "/notify/api/inbox/unread-count", { cookie: `u=${b}` })).body.count,
    ).toBe(1);
  });

  test("health checks the database", async () => {
    expect((await call("GET", "/health")).body).toEqual({ ok: true });
  });
});

describe("templates", () => {
  test("shows unset values, cancellations and suggestion outcomes", () => {
    const cancelled = render(
      edition([uuidv7()], {
        payload: {
          editionId: uuidv7(),
          editionTitle: "Race X",
          editionSlug: "race-x",
          changes: [
            { field: EVENT_STATUS_FIELD, before: "Scheduled", after: "Cancelled" },
            { field: "Venue", before: null, after: "Park" },
          ],
        },
      } as Partial<DomainEvent>),
    );
    expect(cancelled.title).toBe("Race X is cancelled");
    expect(cancelled.lines).toEqual([
      "Event status: Scheduled → Cancelled",
      "Venue: not set → Park",
    ]);

    const review = (outcome: "accepted" | "rejected", editionSlug: string | null) =>
      render({
        ...edition([uuidv7()]),
        type: "race.suggestion.reviewed",
        payload: {
          suggestionId: uuidv7(),
          eventName: "Dawn 10K",
          outcome,
          reviewNote: "Thanks",
          editionSlug,
        },
      } as DomainEvent);
    expect(review("accepted", "dawn-10k")).toEqual({
      title: 'Your suggestion "Dawn 10K" was accepted',
      lines: ["Review note: Thanks"],
      href: "/races/dawn-10k",
    });
    expect(review("rejected", null)).toMatchObject({
      title: 'Your suggestion "Dawn 10K" was not added',
      href: "/suggest",
    });
  });
});

describe("reminder templates", () => {
  const remind = (
    stage: 30 | 14 | 7 | 3,
    daysUntil: number,
    racePack: {
      startsOn: string | null;
      endsOn: string | null;
      venue: string | null;
    } | null = null,
  ) =>
    render({
      ...edition([uuidv7()]),
      type: "schedule.race.reminder",
      payload: {
        editionId: uuidv7(),
        editionTitle: "Bromo Marathon",
        stage,
        daysUntil,
        startDate: "2027-05-02",
        racePack,
      },
    } as DomainEvent);

  test("each stage names the real number of days and links to the season", () => {
    for (const [stage, days] of [
      [30, 30],
      [30, 29],
      [14, 14],
      [7, 6],
      [3, 3],
      [3, 2],
    ] as const) {
      const message = remind(stage, days);
      expect(message.title).toBe(`${days} days to Bromo Marathon`);
      expect(message.href).toBe("/my-races");
      expect(message.lines.length).toBeGreaterThanOrEqual(1);
      expect(message.lines.length).toBeLessThanOrEqual(2);
      for (const line of message.lines) {
        expect(line).not.toMatch(/[!—–]/);
        expect(line).not.toContain("→");
      }
    }
  });

  test("the tone changes by stage", () => {
    expect(remind(30, 30).lines.join(" ")).toContain("month");
    expect(remind(14, 14).lines.join(" ")).toContain("momentum");
    expect(remind(7, 7).lines.join(" ")).toContain("calm");
    expect(remind(3, 3).lines.join(" ")).toContain("gear");
  });

  test("the 3-day message gives race pack dates and venue, or points to the organizer", () => {
    expect(
      remind(3, 3, { startsOn: "2027-04-30", endsOn: "2027-05-01", venue: "Hall A" }).lines[0],
    ).toBe("Race pack collection: 30 Apr to 1 May at Hall A.");
    expect(remind(3, 3, { startsOn: "2027-04-30", endsOn: null, venue: null }).lines[0]).toBe(
      "Race pack collection: 30 Apr.",
    );
    expect(remind(3, 3).lines[0]).toBe("Check the organizer's page for race pack collection.");
    expect(
      remind(7, 7, { startsOn: "2027-04-30", endsOn: null, venue: "Hall A" }).lines.join(" "),
    ).not.toContain("Hall A");
  });
});

test("collection days that differ by distance are named in one line", () => {
  const { lines } = render({
    ...edition([uuidv7()]),
    type: "schedule.race.reminder",
    payload: {
      editionId: uuidv7(),
      editionTitle: "Bromo Marathon",
      stage: 3,
      daysUntil: 3,
      startDate: "2027-05-02",
      racePack: { startsOn: "2027-04-29", endsOn: "2027-04-29", venue: "Hall A" },
      packDays: [
        { rowName: "5K", startsOn: "2027-04-29", endsOn: "2027-04-29" },
        { rowName: "10K", startsOn: "2027-04-30", endsOn: "2027-05-01" },
        { rowName: "Half", startsOn: null, endsOn: null },
      ],
    },
  } as DomainEvent);
  expect(lines[0]).toBe(
    "Race pack collection at Hall A: 5K on 29 Apr, 10K on 30 Apr to 1 May, Half not announced yet.",
  );
});

test("the message after a race names the distance when the runner saved several", () => {
  const after = (rowName?: string) =>
    render({
      ...edition([uuidv7()]),
      type: "schedule.race.after",
      payload: {
        entryId: uuidv7(),
        editionTitle: "Bromo Marathon",
        rowName,
        step: "ask",
        missing: ["medal"],
        fileCount: 0,
        deletesOn: null,
      },
    } as DomainEvent).title;
  expect(after()).toBe("How was Bromo Marathon?");
  expect(after("10K")).toBe("How was Bromo Marathon 10K?");
});

test("a stored message knows its topic", () => {
  expect(topicOf("catalog.event_edition.updated", "Bromo Marathon is cancelled")).toBe(
    "race_cancelled",
  );
  expect(topicOf("catalog.event_edition.updated", "Bromo Marathon changed")).toBe("race_changed");
  expect(topicOf("something.newer", "Hello")).toBeNull();
});

test("env refuses the dev secret in production", () => {
  expect(() =>
    loadEnv({
      NODE_ENV: "production",
      DATABASE_URL: "x",
      SERVER_INTERNAL_URL: "http://a",
      INTERNAL_EVENTS_SECRET: "dev-only-events-secret-change-me-please",
    }),
  ).toThrow();
  expect(new AppError("internal", "x", 503).status).toBe(503);
});
