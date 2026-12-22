import { describe, expect, test } from "bun:test";
import type { ScheduleEntry } from "@runify/validation";
import { computeSeasonSummary } from "../modules/race/schedule/summary";

const TODAY = "2027-01-10";
let n = 0;
function entry(
  over: {
    start?: string | null;
    end?: string | null;
    closes?: string | null;
    status?: ScheduleEntry["runnerStatus"];
    hub?: ScheduleEntry["hubVisibility"];
    event?: ScheduleEntry["edition"]["eventStatus"];
    fee?: [number | null, number | null];
    currency?: string;
    name?: string;
    raceDate?: string;
  } = {},
): ScheduleEntry {
  const id = `e${++n}`;
  return {
    id,
    runnerStatus: over.status ?? "planned",
    priority: null,
    notes: null,
    finishSeconds: null,
    story: null,
    resultsUrl: null,
    photosUrl: null,
    keepFiles: false,
    files: [],
    picture: null,
    hubVisibility: over.hub ?? "active",
    createdAt: "2026-12-01T00:00:00.000Z",
    row: {
      id: `r${n}`,
      editionId: `d${n}`,
      name: over.name ?? "10K",
      distanceMeters: null,
      legs: [],
      feeMin: over.fee?.[0] ?? null,
      feeMax: over.fee?.[1] ?? null,
      currency: over.currency ?? "IDR",
      raceDate: over.raceDate ?? null,
      startTime: null,
      cutoffMinutes: null,
      racePackStartsOn: null,
      racePackEndsOn: null,
      description: null,
      benefits: [],
      links: [],
      publishStatus: "published",
    },
    edition: {
      id: `d${n}`,
      slug: id,
      title: `Race ${id}`,
      sport: "running",
      startDate: over.start === undefined ? "2027-03-01" : over.start,
      endDate: over.end ?? null,
      expectedMonth: null,
      phases: [],
      banner: null,
      mapEmbedUrl: null,
      checkedAt: null,
      timezone: "Asia/Jakarta",
      venue: null,
      city: null,
      province: null,
      country: "ID",
      registrationOpensOn: null,
      registrationClosesOn: over.closes ?? null,
      racePackStartsOn: null,
      racePackEndsOn: null,
      racePackVenue: null,
      racePackProxy: null,
      eventStatus: over.event ?? "scheduled",
      links: [],
      publishStatus: "published",
    },
    listed: true,
  };
}
const summary = (entries: ScheduleEntry[]) => computeSeasonSummary(entries, TODAY);

describe("next race", () => {
  test("is the earliest scheduled, dated, unskipped race from today", () => {
    const entries = [
      entry({ start: "2027-01-05" }),
      entry({ start: "2027-01-12", event: "cancelled" }),
      entry({ start: "2027-01-13", status: "skipped" }),
      entry({ start: null }),
      entry({ start: "2027-01-20", name: "Half" }),
      entry({ start: "2027-01-15", hub: "archived" }),
    ];
    expect(summary(entries).next).toMatchObject({ entryId: entries[4]?.id, daysUntil: 10 });
    expect(summary(entries).next?.title).toContain("Half");
    expect(summary([entry({ start: TODAY })]).next?.daysUntil).toBe(0);
    expect(summary([]).next).toBeNull();
  });
});

describe("race day per distance", () => {
  test("a distance with its own day counts to that day, and never clashes with its race", () => {
    const sunday = entry({ start: "2027-04-03", end: "2027-04-04", raceDate: "2027-04-04" });
    expect(summary([sunday]).next).toMatchObject({ date: "2027-04-04" });
    const other = entry({ start: "2027-04-17" });
    expect(summary([sunday, other]).clashes).toEqual([
      { entryIds: [sunday.id, other.id], kind: "tight", gapDays: 13 },
    ]);
    const moved = entry({ start: "2027-05-01", raceDate: "2027-04-04" });
    expect(summary([moved]).next).toMatchObject({ date: "2027-05-01" });
  });
});

describe("clashes", () => {
  test("two distances of one race never clash, and count once against another race", () => {
    const saturday = entry({ start: "2027-04-03", end: "2027-04-04", name: "10K" });
    const sunday = entry({ start: "2027-04-03", end: "2027-04-04", name: "Half" });
    sunday.edition = saturday.edition;
    expect(summary([saturday, sunday]).clashes).toEqual([]);
    const other = entry({ start: "2027-04-10" });
    expect(summary([saturday, sunday, other]).clashes).toEqual([
      { entryIds: [saturday.id, other.id], kind: "tight", gapDays: 6 },
    ]);
    saturday.runnerStatus = "completed";
    expect(summary([saturday, sunday, other]).clashes[0]?.entryIds[0]).toBe(sunday.id);
  });

  test("flags overlaps and gaps under 14 days between adjacent races, in order", () => {
    const a = entry({ start: "2027-04-01", end: "2027-04-03" });
    const b = entry({ start: "2027-04-03" });
    const c = entry({ start: "2027-04-16" }); // 13 days after b
    const d = entry({ start: "2027-05-01" }); // 15 days after c: fine
    const { clashes } = summary([d, c, b, a]);
    expect(clashes).toEqual([
      { entryIds: [a.id, b.id], kind: "overlap", gapDays: 0 },
      { entryIds: [b.id, c.id], kind: "tight", gapDays: 13 },
    ]);
  });

  test("a long event overlaps every race inside it, not just the next one", () => {
    const long = entry({ start: "2027-06-01", end: "2027-06-10" });
    const x = entry({ start: "2027-06-03" });
    const y = entry({ start: "2027-06-05" });
    const kinds = summary([long, x, y]).clashes.map((c) => `${c.entryIds.join(">")}:${c.kind}`);
    expect(kinds).toEqual([
      `${long.id}>${x.id}:overlap`,
      `${long.id}>${y.id}:overlap`,
      `${x.id}>${y.id}:tight`,
    ]);
  });

  test("skipped, archived, postponed and past races never clash", () => {
    const base = entry({ start: "2027-04-01" });
    const others = [
      entry({ start: "2027-04-01", status: "skipped" }),
      entry({ start: "2027-04-02", hub: "archived" }),
      entry({ start: "2027-04-02", event: "postponed" }),
    ];
    expect(summary([base, ...others]).clashes).toEqual([]);
  });
});

describe("deadlines", () => {
  test("lists planned entries closing within 30 days, today included, soonest first", () => {
    const today = entry({ closes: TODAY });
    const edge = entry({ closes: "2027-02-09" });
    const late = entry({ closes: "2027-02-10" });
    const gone = entry({ closes: "2027-01-09" });
    const done = entry({ closes: "2027-01-20", status: "registered" });
    const { deadlines } = summary([edge, late, gone, done, today]);
    expect(deadlines.map((d) => [d.entryId, d.daysUntil])).toEqual([
      [today.id, 0],
      [edge.id, 30],
    ]);
  });
});

describe("fees", () => {
  test("sums the lowest listed fee per currency over entries that cost money", () => {
    const entries = [
      entry({ fee: [300_000, 500_000] }),
      entry({ fee: [null, 200_000], status: "completed" }),
      entry({ fee: [100_000, null], currency: "USD" }),
      entry({ fee: [900_000, null], status: "skipped" }),
      entry({ fee: [900_000, null], hub: "archived" }),
      entry({ fee: [null, null] }),
    ];
    expect(summary(entries).fees).toEqual([
      { currency: "IDR", total: 500_000 },
      { currency: "USD", total: 100_000 },
    ]);
  });
});
