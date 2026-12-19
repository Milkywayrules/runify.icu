import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import type { CalendarFeed, CategoryRow, EditionDetail } from "@runify/validation";
import { fold, zonedToUtc } from "../modules/race/schedule/ics";
import { adminPath, people, publishedEdition } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const FEED = "/api/race/schedule/feed";
const save = (cookie: string, categoryRowId: string) =>
  h.call<{ id: string }>("POST", "/api/race/schedule", { cookie, body: { categoryRowId } });

async function feedFor(cookie: string) {
  const { body } = await h.call<CalendarFeed>("POST", FEED, { cookie });
  const res = await h.call<string>("GET", body.path as string);
  return { path: body.path as string, ...res };
}

describe("feed lifecycle", () => {
  test("is created, rotated and revoked by its owner, and old URLs die at once", async () => {
    const { runner } = await people(h);
    expect(
      (await h.call<CalendarFeed>("GET", FEED, { cookie: runner.cookie })).body.path,
    ).toBeNull();
    expect((await h.call("GET", FEED)).status).toBe(401);

    const first = await feedFor(runner.cookie);
    expect(first.path).toMatch(/^\/api\/race\/calendar\/[A-Za-z0-9_-]{43}\.ics$/);
    expect(first.status).toBe(200);
    expect(first.headers.get("content-type")).toContain("text/calendar");
    expect(first.headers.get("cache-control")).toBe("private, max-age=900");

    const second = await feedFor(runner.cookie);
    expect(second.path).not.toBe(first.path);
    expect((await h.call("GET", first.path)).status).toBe(404);
    expect((await h.call("GET", second.path)).status).toBe(200);

    const revoked = await h.call<CalendarFeed>("DELETE", FEED, { cookie: runner.cookie });
    expect(revoked.body.path).toBeNull();
    expect((await h.call("GET", second.path)).status).toBe(404);
    expect((await h.call("GET", "/api/race/calendar/not-a-token.ics")).status).toBe(404);
    expect((await h.call("GET", "/api/race/calendar/not-a-token")).status).toBe(404);
  });
});

describe("feed content", () => {
  test("lists active dated races with live data and never the runner's notes", async () => {
    const { admin, runner } = await people(h);
    const week = await publishedEdition(
      h,
      admin.cookie,
      {
        title: "Pekan Run; Special, Edition",
        startDate: "2099-05-02",
        endDate: "2099-05-04",
        venue: "Stadion Contoh",
        city: "Bandung",
      },
      [{ name: "10K" }],
    );
    const timed = await publishedEdition(
      h,
      admin.cookie,
      { title: "Pagi Run", startDate: "2099-06-01" },
      [{ name: "Half", startTime: "05:30", cutoffMinutes: 180 }],
    );
    const cancelled = await publishedEdition(h, admin.cookie, {
      title: "Batal Run",
      startDate: "2099-07-01",
    });
    const postponed = await publishedEdition(h, admin.cookie, {
      title: "Tunda Run",
      startDate: "2099-08-01",
      eventStatus: "postponed",
    });
    const undated = await publishedEdition(h, admin.cookie, {
      title: "Tanpa Tanggal",
      startDate: null,
    });
    const skipped = await publishedEdition(h, admin.cookie, {
      title: "Lewat Run",
      startDate: "2099-09-01",
    });
    const archived = await publishedEdition(h, admin.cookie, {
      title: "Arsip Run",
      startDate: "2099-10-01",
    });

    const entries = new Map<string, string>();
    for (const e of [week, timed, cancelled, postponed, undated, skipped, archived]) {
      const row = e.rows[0] as CategoryRow;
      entries.set(e.title, (await save(runner.cookie, row.id)).body.id);
    }
    await h.call("PATCH", `/api/race/schedule/${entries.get("Lewat Run")}`, {
      cookie: runner.cookie,
      body: { runnerStatus: "skipped" },
    });
    await h.call("PATCH", `/api/race/schedule/${entries.get("Arsip Run")}`, {
      cookie: runner.cookie,
      body: { hubVisibility: "archived" },
    });
    await h.call("PATCH", `/api/race/schedule/${entries.get("Pekan Run; Special, Edition")}`, {
      cookie: runner.cookie,
      body: { notes: "SECRET-NOTE" },
    });
    await h.call<EditionDetail>("PATCH", adminPath(`/editions/${cancelled.id}`), {
      cookie: admin.cookie,
      body: { eventStatus: "cancelled" },
    });

    const { body } = await feedFor(runner.cookie);
    const ics = body as string;
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).not.toContain("SECRET-NOTE");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).not.toMatch(/Tunda|Tanpa|Lewat|Arsip/);

    // Multi-day, all-day: DTEND is the day after the last day.
    expect(ics).toContain("SUMMARY:Pekan Run\\; Special\\, Edition – 10K");
    expect(ics).toContain("DTSTART;VALUE=DATE:20990502\r\nDTEND;VALUE=DATE:20990505");
    expect(ics).toContain("LOCATION:Stadion Contoh\\, Bandung");
    expect(ics).toContain(`UID:${entries.get("Pekan Run; Special, Edition")}@runify.icu`);
    expect(ics).toContain("URL:http://localhost:3100/races/pekan-run-special-edition");
    // 05:30 Jakarta (UTC+7) is 22:30 the evening before, UTC; cut-off makes it three hours.
    expect(ics).toContain("DTSTART:20990531T223000Z\r\nDTEND:20990601T013000Z");
    expect(ics).toMatch(/SUMMARY:Batal Run[\s\S]*?STATUS:CANCELLED/);
  });
});

describe("ics encoding", () => {
  test("folds at 75 octets without splitting a character, and unfolds back", () => {
    const line = `SUMMARY:${"Lari pagi di Kota Bandung – rute indah ".repeat(6)}`;
    const folded = fold(line);
    for (const part of folded.split("\r\n"))
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replaceAll("\r\n ", "")).toBe(line);
    expect(fold("SHORT:line")).toBe("SHORT:line");
  });

  test("local start times convert to UTC for any zone", () => {
    expect(zonedToUtc("2027-04-18", "06:00", "Asia/Jakarta").toISOString()).toBe(
      "2027-04-17T23:00:00.000Z",
    );
    expect(zonedToUtc("2027-07-01", "08:00", "Europe/Amsterdam").toISOString()).toBe(
      "2027-07-01T06:00:00.000Z",
    );
    expect(zonedToUtc("2027-01-01", "08:00", "UTC").toISOString()).toBe("2027-01-01T08:00:00.000Z");
  });
});
