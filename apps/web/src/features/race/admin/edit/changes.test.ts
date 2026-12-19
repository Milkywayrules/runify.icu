import { expect, test } from "bun:test";
import type { Edition } from "@runify/validation";
import { adoptSaved, allChanges, heldBack, payloadOf, validChanges } from "./changes";
import { type EditionValues, editionToValues, validateEdition } from "./edition-values";

const ROW = "019b3f00-0000-7000-8000-000000000001";
const ids = ["4f6c0a52-3a55-4c38-9a3c-0d9a5f0c1a11", "4f6c0a52-3a55-4c38-9a3c-0d9a5f0c1a12"];
const saved: Edition = {
  id: "e1",
  slug: "ombak-pagi",
  title: "Ombak Pagi 2027",
  sport: "running",
  startDate: "2027-06-05",
  endDate: "2027-06-06",
  expectedMonth: null,
  timezone: "Asia/Jakarta",
  venue: null,
  city: "Bandung",
  province: "Jawa Barat",
  country: "ID",
  organizerName: null,
  description: null,
  registrationOpensOn: null,
  registrationClosesOn: null,
  racePackStartsOn: null,
  racePackEndsOn: null,
  racePackVenue: null,
  racePackProxy: null,
  racePackInfo: null,
  phases: [],
  banner: null,
  mapEmbedUrl: null,
  eventStatus: "scheduled",
  links: [],
  sourceUrl: null,
  publishStatus: "draft",
  updatedAt: "2026-12-19T00:00:00.000Z",
  checkedAt: null,
};
const typed = (patch: Partial<EditionValues>, from = saved) => ({
  ...editionToValues(from),
  ...patch,
});
const phase = (i: number, patch = {}) => ({
  id: ids[i] as string,
  name: `Phase ${i + 1}`,
  opensOn: "2027-01-01",
  closesOn: null,
  prices: {},
  ...patch,
});

test("an untouched form has nothing to save", () => {
  expect(allChanges(typed({}), saved)).toEqual({});
  expect(allChanges(typed({ title: " Ombak Pagi 2027 " }), saved)).toEqual({});
});

test("a wrong field waits, the rest is saved", () => {
  const values = typed({ title: "O", venue: "Pantai", sourceUrl: "nope" });
  expect(validChanges(values, saved)).toEqual({ venue: "Pantai" });
  expect(heldBack(values).sort()).toEqual(["sourceUrl", "title"]);
});

test("dates that clash with a saved date wait together", () => {
  const values = typed({ startDate: "2027-06-12", venue: "Pantai" });
  expect(validateEdition(values)).toHaveProperty("endDate");
  expect(validChanges(values, saved)).toEqual({ venue: "Pantai" });
  const pack = { ...saved, racePackStartsOn: "2027-06-04" };
  const earlier = typed({ startDate: "2027-06-01", endDate: null, city: "Batu" }, pack);
  expect(validChanges(earlier, pack)).toEqual({ city: "Batu" });
});

test("an unfinished phase or link does not hold back the others", () => {
  const values = typed({
    phases: [phase(0, { prices: { [ROW]: { fee: 350000, quota: "" } } }), phase(1, { name: "" })],
    links: [
      { kind: "official", label: "Official site", url: "https://example.com" },
      { kind: "social", label: "Social", url: "" },
    ],
  });
  const changes = validChanges(values, saved);
  expect(changes.phases).toEqual([
    {
      id: ids[0] as string,
      name: "Phase 1",
      opensOn: "2027-01-01",
      closesOn: null,
      prices: [{ categoryRowId: ROW, fee: 350000, quota: null }],
    },
  ]);
  expect(changes.links).toHaveLength(1);
  expect(heldBack(values)).toEqual(["phases.1.name"]);
});

test("a saved phase keeps its saved version while it is being changed", () => {
  const [old] = [{ ...phase(0), prices: [] }];
  const withPhase = { ...saved, phases: [old] };
  const values = typed({ phases: [phase(0, { opensOn: null })] }, withPhase);
  expect(validChanges(values, withPhase)).toEqual({});
  expect(validateEdition(values)).toEqual({ "phases.0.opensOn": "Pick the opening date" });
});

test("a price problem is found under its category", () => {
  const values = typed({ phases: [phase(0, { prices: { [ROW]: { fee: 5, quota: 0 } } })] });
  expect(Object.keys(validateEdition(values))).toEqual([`phases.0.prices.${ROW}.quota`]);
});

test("only a month is sent without dates, and the dates stay in the form", () => {
  const values = typed({ dateMode: "month", expectedMonth: "2027-07" });
  expect(validChanges(values, saved)).toEqual({
    startDate: null,
    endDate: null,
    expectedMonth: "2027-07",
  });
  expect(values.startDate).toBe("2027-06-05");
});

test("an answer brings derived fields without touching what was typed since", () => {
  const before = { ...saved, startDate: null, endDate: null, expectedMonth: "2027-06" };
  const sent = { startDate: "2027-06-05", phases: [{ ...phase(0), prices: [] }] };
  const now = typed(
    {
      dateMode: "date",
      startDate: "2027-06-05",
      phases: [phase(0)],
      title: "Ombak Pagi 2027 ",
      venue: "Pan",
    },
    before,
  );
  const answer = {
    ...before,
    ...sent,
    expectedMonth: null,
    registrationOpensOn: "2027-01-01",
    organizerName: "Changed by someone else",
  };
  const after = adoptSaved(now, { ...payloadOf(before), ...sent }, answer);
  expect(after).toEqual({
    ...now,
    expectedMonth: null,
    registrationOpensOn: "2027-01-01",
    organizerName: "Changed by someone else",
  });
});

test("another admin's change never looks like an edit of ours", () => {
  const next = { ...saved, city: "Bogor", venue: "Kebun Raya" };
  const after = adoptSaved(typed({ venue: "Pantai" }), payloadOf(saved), next);
  expect(allChanges(after, next)).toEqual({ venue: "Pantai" });
  expect(after.city).toBe("Bogor");
});
