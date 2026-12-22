import { EVENT_STATUS_FIELD, type FieldChange } from "@runify/events";
import type { Leg, Phase, RaceLink } from "@runify/validation";
import type { EditionRecord, RowRecord } from "./shape";

interface Spec<R> {
  label: string;
  raw: (r: R) => unknown;
  show: (r: R) => string | null;
  /** Used when both sides read the same but the data differs (e.g. only a URL changed). */
  detail?: (r: R) => string | null;
  /** Replaces before/after entirely, for text too long to quote. */
  summary?: FieldChange["after"];
}

const MAX = 120;
const clip = (text: string | null) =>
  text !== null && text.length > MAX ? `${text.slice(0, MAX - 1)}…` : text;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).replaceAll("_", " ");
const plain = <R>(label: string, raw: (r: R) => string | null): Spec<R> => ({
  label,
  raw,
  show: raw,
});
const named = <R>(label: string, raw: (r: R) => string): Spec<R> => ({
  label,
  raw,
  show: (r) => capital(raw(r)),
});

export function distance(meters: number | null): string | null {
  if (meters === null) return null;
  return meters < 1000 ? `${meters} m` : `${Number((meters / 1000).toFixed(3))} km`;
}
const legs = (value: Leg[]) =>
  value.length === 0
    ? null
    : value.map((l) => `${capital(l.discipline)} ${distance(l.distanceMeters)}`).join(" · ");
const labels = (value: RaceLink[]) =>
  value.length === 0 ? null : value.map((l) => l.label).join(", ");
const withUrls = (value: RaceLink[]) =>
  value.length === 0
    ? null
    : value.map((l) => `${l.label} (${l.url.replace(/^https?:\/\//, "")})`).join(", ");
const money = (n: number) => n.toLocaleString("en-US");
export function fee(row: Pick<RowRecord, "feeMin" | "feeMax" | "currency">): string | null {
  const { feeMin, feeMax, currency } = row;
  if (feeMin === null && feeMax === null) return null;
  if (feeMin === null || feeMax === null || feeMin === feeMax)
    return `${currency} ${money((feeMin ?? feeMax) as number)}`;
  return `${currency} ${money(feeMin)} – ${money(feeMax)}`;
}

const month = (value: string | null) =>
  value &&
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${value}-01T00:00:00Z`),
  );
const phaseDates = (p: Phase) => `${p.name} ${p.opensOn}${p.closesOn ? ` to ${p.closesOn}` : ""}`;
const phaseText = (phases: Phase[], prices: boolean) =>
  phases.length === 0
    ? null
    : phases
        .map((p) => {
          const fees = p.prices.flatMap((x) => (x.fee === null ? [] : [money(x.fee)]));
          return prices && fees.length > 0 ? `${p.name} ${fees.join(", ")}` : phaseDates(p);
        })
        .join("; ");

/** Savers hear about these fields. Banner, map and source link are ours and stay quiet. */
const editionSpecs: Spec<EditionRecord>[] = [
  plain("Title", (r) => r.title),
  named("Sport", (r) => r.sport),
  plain("Start date", (r) => r.startDate),
  plain("End date", (r) => r.endDate),
  {
    label: "Expected month",
    raw: (r) => r.expectedMonth,
    show: (r) => month(r.expectedMonth),
  },
  plain("Time zone", (r) => r.timezone),
  plain("Venue", (r) => r.venue),
  plain("City", (r) => r.city),
  plain("Province", (r) => r.province),
  plain("Country", (r) => r.country),
  plain("Organizer", (r) => r.organizerName),
  { label: "Description", raw: (r) => r.description, show: () => null, summary: "updated" },
  {
    label: "Registration phases",
    raw: (r) => r.phases,
    show: (r) => phaseText(r.phases, false),
    detail: (r) => phaseText(r.phases, true),
  },
  plain("Registration opens", (r) => r.registrationOpensOn),
  plain("Registration closes", (r) => r.registrationClosesOn),
  plain("Race pack collection from", (r) => r.racePackStartsOn),
  plain("Race pack collection until", (r) => r.racePackEndsOn),
  plain("Race pack venue", (r) => r.racePackVenue),
  {
    label: "Someone else can collect the race pack",
    raw: (r) => r.racePackProxy,
    show: (r) => (r.racePackProxy === null ? null : r.racePackProxy === "allowed" ? "Yes" : "No"),
  },
  { label: "Race pack details", raw: (r) => r.racePackInfo, show: () => null, summary: "updated" },
  named(EVENT_STATUS_FIELD, (r) => r.eventStatus),
  {
    label: "Links",
    raw: (r) => r.links,
    show: (r) => labels(r.links),
    detail: (r) => withUrls(r.links),
  },
  named("Listing", (r) => r.publishStatus),
];

const rowSpecs: Spec<RowRecord>[] = [
  plain("Name", (r) => r.name),
  { label: "Distance", raw: (r) => r.distanceMeters, show: (r) => distance(r.distanceMeters) },
  { label: "Legs", raw: (r) => r.legs, show: (r) => legs(r.legs) },
  { label: "Fee", raw: (r) => [r.feeMin, r.feeMax, r.currency], show: fee },
  plain("Race day", (r) => r.raceDate),
  plain("Start time", (r) => r.startTime),
  {
    label: "Cut-off",
    raw: (r) => r.cutoffMinutes,
    show: (r) => (r.cutoffMinutes === null ? null : `${r.cutoffMinutes} min`),
  },
  { label: "Description", raw: (r) => r.description, show: () => null, summary: "updated" },
  plain("Race pack collection from", (r) => r.racePackStartsOn),
  plain("Race pack collection until", (r) => r.racePackEndsOn),
  {
    label: "Benefits",
    raw: (r) => r.benefits,
    show: (r) => (r.benefits.length === 0 ? null : r.benefits.join(", ")),
  },
  {
    label: "Links",
    raw: (r) => r.links,
    show: (r) => labels(r.links),
    detail: (r) => withUrls(r.links),
  },
  named("Listing", (r) => r.publishStatus),
];

function diff<R>(specs: Spec<R>[], before: R, after: R): FieldChange[] {
  const changes: FieldChange[] = [];
  for (const spec of specs) {
    if (JSON.stringify(spec.raw(before)) === JSON.stringify(spec.raw(after))) continue;
    if (spec.summary !== undefined) {
      changes.push({ field: spec.label, before: null, after: spec.summary });
      continue;
    }
    let [was, now] = [spec.show(before), spec.show(after)];
    if (was === now && spec.detail) [was, now] = [spec.detail(before), spec.detail(after)];
    changes.push({ field: spec.label, before: clip(was), after: clip(now) });
  }
  return changes;
}

export const editionChanges = (before: EditionRecord, after: EditionRecord) =>
  diff(editionSpecs, before, after);
export const rowChanges = (before: RowRecord, after: RowRecord) => diff(rowSpecs, before, after);
