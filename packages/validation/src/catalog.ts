import { z } from "zod";
import { CalendarDate, HttpUrl, optionalText, PageQuery, RaceLink, Uuid } from "./common";

export const SPORTS = [
  "running",
  "trail_running",
  "triathlon",
  "duathlon",
  "aquathlon",
  "cycling",
  "swimming",
] as const;
export const Sport = z.enum(SPORTS);
export type Sport = z.infer<typeof Sport>;

export const DISCIPLINES = ["swim", "bike", "run"] as const;
export const PUBLISH_STATUSES = ["draft", "published", "unpublished"] as const;
export const PublishStatus = z.enum(PUBLISH_STATUSES);
export type PublishStatus = z.infer<typeof PublishStatus>;
export const EVENT_STATUSES = ["scheduled", "postponed", "cancelled"] as const;
export const EventStatus = z.enum(EVENT_STATUSES);
export type EventStatus = z.infer<typeof EventStatus>;

/** Can someone else collect the race pack? Null means the organizer has not said. */
export const RACE_PACK_PROXIES = ["allowed", "not_allowed"] as const;
export const RacePackProxy = z.enum(RACE_PACK_PROXIES);
export type RacePackProxy = z.infer<typeof RacePackProxy>;

export const Leg = z.object({
  discipline: z.enum(DISCIPLINES),
  distanceMeters: z.number().int().positive().max(1_000_000),
});
export type Leg = z.infer<typeof Leg>;

const Links = z.array(RaceLink).max(20);
const timezones = new Set([...Intl.supportedValuesOf("timeZone"), "UTC"]);

/** YYYY-MM, for a race that has a month but no date yet. */
export const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");

export const PhasePrice = z.object({
  categoryRowId: Uuid,
  fee: z.number().int().min(0).max(1_000_000_000).nullable(),
  quota: z.number().int().positive().max(1_000_000).nullable(),
});
export type PhasePrice = z.infer<typeof PhasePrice>;
export const Phase = z.object({
  id: Uuid,
  name: z.string().trim().min(1).max(60),
  opensOn: CalendarDate,
  closesOn: CalendarDate.nullable(),
  prices: z.array(PhasePrice).max(60),
});
export type Phase = z.infer<typeof Phase>;

export const BANNER_SCENES = ["road", "city", "track", "hills", "coast"] as const;
export const BANNER_PALETTES = 8;
/** Null on a race means: draw it from the title alone. */
export const Banner = z.object({
  variant: z.number().int().min(0).max(9999),
  scene: z.enum(BANNER_SCENES).nullable(),
  palette: z
    .number()
    .int()
    .min(0)
    .max(BANNER_PALETTES - 1)
    .nullable(),
  showName: z.boolean(),
});
export type Banner = z.infer<typeof Banner>;

const MAP_EMBED = /^https:\/\/www\.google\.com\/maps\/embed\?[^\s"'<>]+$/;
/** Accepts the address, or the whole HTML from "Embed a map" in Google Maps. */
export const MapEmbedUrl = z
  .string()
  .max(6_000)
  .nullish()
  .transform((value) => {
    const src = value?.match(/src=["']([^"']+)["']/)?.[1] ?? value;
    return src?.trim().replaceAll("&amp;", "&") || null;
  })
  .refine((url) => url === null || (url.length <= 4_000 && MAP_EMBED.test(url)), {
    error: "Paste the code from Google Maps: Share, then Embed a map",
  });

export const EditionFields = z.object({
  title: z.string().trim().min(3).max(160),
  sport: Sport,
  startDate: CalendarDate.nullable(),
  endDate: CalendarDate.nullable(),
  expectedMonth: Month.nullable(),
  timezone: z.string().refine((tz) => timezones.has(tz), "Unknown timezone"),
  venue: optionalText(160),
  city: optionalText(80),
  province: optionalText(80),
  country: z.string().trim().toUpperCase().length(2),
  organizerName: optionalText(160),
  description: optionalText(10_000),
  registrationOpensOn: CalendarDate.nullable(),
  registrationClosesOn: CalendarDate.nullable(),
  racePackStartsOn: CalendarDate.nullable(),
  racePackEndsOn: CalendarDate.nullable(),
  racePackVenue: optionalText(160),
  racePackProxy: RacePackProxy.nullable(),
  racePackInfo: optionalText(2_000),
  phases: z.array(Phase).max(12),
  banner: Banner.nullable(),
  mapEmbedUrl: MapEmbedUrl,
  eventStatus: EventStatus,
  links: Links,
  /** Where the details came from. Never in public answers. */
  sourceUrl: HttpUrl.nullable(),
});

/** Cross-field rules, applied to the merged record so partial updates are checked too. */
export function editionProblems(e: {
  startDate: string | null;
  endDate: string | null;
  registrationOpensOn: string | null;
  registrationClosesOn: string | null;
  racePackStartsOn: string | null;
  racePackEndsOn: string | null;
  phases?: Pick<Phase, "id" | "name" | "opensOn" | "closesOn" | "prices">[];
}): Record<string, string> {
  const problems: Record<string, string> = {};
  const names = new Set<string>();
  const ids = new Set<string>();
  (e.phases ?? []).forEach((phase, i) => {
    const name = phase.name.trim().toLowerCase();
    if (names.has(name)) problems[`phases.${i}.name`] = "Two phases have this name";
    names.add(name);
    if (ids.has(phase.id)) problems[`phases.${i}.id`] = "Two phases have this id";
    ids.add(phase.id);
    if (phase.closesOn && phase.closesOn < phase.opensOn)
      problems[`phases.${i}.closesOn`] = "Must be on or after the opening date";
    if (new Set(phase.prices.map((p) => p.categoryRowId)).size !== phase.prices.length)
      problems[`phases.${i}.prices`] = "A category has two prices in this phase";
  });
  if (e.endDate && !e.startDate) problems.startDate = "Set a start date first";
  if (e.startDate && e.endDate && e.endDate < e.startDate)
    problems.endDate = "Must be on or after the start date";
  if (
    e.registrationOpensOn &&
    e.registrationClosesOn &&
    e.registrationClosesOn < e.registrationOpensOn
  )
    problems.registrationClosesOn = "Must be on or after the opening date";
  if (e.racePackEndsOn && !e.racePackStartsOn)
    problems.racePackStartsOn = "Set a collection start date first";
  if (e.racePackStartsOn && e.racePackEndsOn && e.racePackEndsOn < e.racePackStartsOn)
    problems.racePackEndsOn = "Must be on or after the collection start";
  const lastDay = e.endDate ?? e.startDate;
  if (e.racePackStartsOn && lastDay && e.racePackStartsOn > lastDay)
    problems.racePackStartsOn = "Collection must start on or before the race's last day";
  return problems;
}

export const CreateEdition = EditionFields.partial().required({ title: true, sport: true });
export type CreateEdition = z.infer<typeof CreateEdition>;
export const UpdateEdition = EditionFields.partial();
export type UpdateEdition = z.infer<typeof UpdateEdition>;

const Benefits = z
  .array(z.string().trim().min(1).max(60))
  .max(20)
  .refine(
    (items) => new Set(items.map((item) => item.toLowerCase())).size === items.length,
    "Each benefit can be listed once",
  );

export const CategoryRowFields = z.object({
  name: z.string().trim().min(1).max(80),
  distanceMeters: z.number().int().positive().max(1_000_000).nullable(),
  legs: z.array(Leg).max(10),
  feeMin: z.number().int().min(0).max(1_000_000_000).nullable(),
  feeMax: z.number().int().min(0).max(1_000_000_000).nullable(),
  currency: z.string().trim().toUpperCase().length(3),
  /** For a race over several days: the one day this distance is run. Null: every day of the race. */
  raceDate: CalendarDate.nullable(),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm")
    .nullable(),
  cutoffMinutes: z.number().int().positive().max(20_160).nullable(),
  description: optionalText(5_000),
  benefits: Benefits,
  links: Links,
  /** Replaces the race's own collection dates for this category. */
  racePackStartsOn: CalendarDate.nullable(),
  racePackEndsOn: CalendarDate.nullable(),
});
export function categoryRowProblems(
  row: {
    feeMin: number | null;
    feeMax: number | null;
    raceDate?: string | null;
    racePackStartsOn?: string | null;
    racePackEndsOn?: string | null;
  },
  /** The race's own days, to check the race day of the distance against. */
  race?: { startDate: string | null; endDate: string | null },
): Record<string, string> {
  const problems: Record<string, string> = {};
  if (row.raceDate && race) {
    if (!race.startDate) problems.raceDate = "Set the race's date first";
    else if (row.raceDate < race.startDate || row.raceDate > (race.endDate ?? race.startDate))
      problems.raceDate = "Must be one of the race's days";
  }
  if (row.feeMin !== null && row.feeMax !== null && row.feeMax < row.feeMin)
    problems.feeMax = "Must be at least the lowest fee";
  if (row.racePackEndsOn && !row.racePackStartsOn)
    problems.racePackStartsOn = "Set a collection start date first";
  if (row.racePackStartsOn && row.racePackEndsOn && row.racePackEndsOn < row.racePackStartsOn)
    problems.racePackEndsOn = "Must be on or after the collection start";
  return problems;
}

/**
 * The days one distance is run: its own race day, or every day of the race. A race day that no
 * longer falls within the race, after the race moved, is ignored until an admin fixes it.
 */
export function raceDaysOf(
  edition: { startDate: string | null; endDate: string | null },
  row: { raceDate?: string | null },
): { start: string; end: string } | null {
  const { startDate: start } = edition;
  if (!start) return null;
  const end = edition.endDate ?? start;
  const day = row.raceDate;
  return day && day >= start && day <= end ? { start: day, end: day } : { start, end };
}

/** The distance's own race day, only when the race has more days to choose from. */
export function ownRaceDay(
  edition: { startDate: string | null; endDate: string | null },
  row: { raceDate?: string | null },
): string | null {
  if (!edition.endDate || edition.endDate === edition.startDate) return null;
  const days = raceDaysOf(edition, row);
  return days && days.start === days.end ? days.start : null;
}

/** Overall registration window and fee range that follow from the phases. */
export function phaseWindow(phases: Pick<Phase, "opensOn" | "closesOn">[]) {
  if (phases.length === 0) return null;
  const opens = phases.map((p) => p.opensOn).sort();
  const closes = phases.map((p) => p.closesOn);
  return {
    registrationOpensOn: opens[0] as string,
    registrationClosesOn: closes.includes(null)
      ? null
      : ((closes as string[]).sort().at(-1) as string),
  };
}
export function phaseFees(phases: Pick<Phase, "prices">[], categoryRowId: string) {
  const fees = phases
    .flatMap((p) => p.prices)
    .filter((p) => p.categoryRowId === categoryRowId && p.fee !== null)
    .map((p) => p.fee as number);
  return fees.length === 0 ? null : { feeMin: Math.min(...fees), feeMax: Math.max(...fees) };
}
export const CreateCategoryRow = CategoryRowFields.partial().required({ name: true });
export type CreateCategoryRow = z.infer<typeof CreateCategoryRow>;
export const UpdateCategoryRow = CategoryRowFields.partial();
export type UpdateCategoryRow = z.infer<typeof UpdateCategoryRow>;

export const SetPublishStatus = z.object({ publishStatus: z.enum(["published", "unpublished"]) });

export const CATALOG_SORTS = ["date", "title"] as const;
export const CatalogQuery = PageQuery.extend({
  q: z.string().trim().max(120).optional(),
  sport: Sport.optional(),
  city: z.string().trim().max(80).optional(),
  /** Inclusive month range, YYYY-MM. */
  from: Month.optional(),
  to: Month.optional(),
  /** Hidden by default: races whose last day has passed. */
  includePast: z.stringbool().default(false),
  sort: z.enum(CATALOG_SORTS).default("date"),
});
export type CatalogQuery = z.infer<typeof CatalogQuery>;

export const AdminEditionQuery = PageQuery.extend({
  q: z.string().trim().max(120).optional(),
  publishStatus: PublishStatus.optional(),
});

export const CategoryRow = CategoryRowFields.extend({
  id: z.string(),
  editionId: z.string(),
  publishStatus: PublishStatus,
});
export type CategoryRow = z.infer<typeof CategoryRow>;

export const Edition = EditionFields.extend({
  id: z.string(),
  slug: z.string(),
  publishStatus: PublishStatus,
  updatedAt: z.string(),
  /** When an admin last confirmed the details. */
  checkedAt: z.string().nullable(),
});
export type Edition = z.infer<typeof Edition>;

/** Detail shape; public callers only ever receive published rows. */
export interface EditionDetail extends Edition {
  rows: CategoryRow[];
  /** How many runners have it in My races. */
  saves: number;
  photos: RacePhoto[];
  notices: RaceNotice[];
}
export const RACE_PHOTO_KINDS = ["picture", "gallery"] as const;
export const MAX_GALLERY_PHOTOS = 8;
/** `picture` takes the place of the generated banner. */
export interface RacePhoto {
  id: string;
  kind: (typeof RACE_PHOTO_KINDS)[number];
  url: string;
  source: string;
}
export const RacePhotoUpload = z.object({
  kind: z.enum(RACE_PHOTO_KINDS),
  source: z.string().trim().min(1, "Say where the picture comes from").max(160),
});
export interface RaceNotice {
  id: string;
  text: string;
  postedAt: string;
}
export const PostNotice = z.object({ text: z.string().trim().min(3).max(500) });

export const REPORT_STATUSES = ["open", "fixed", "not_a_mistake"] as const;
export const ReportStatus = z.enum(REPORT_STATUSES);
export type ReportStatus = z.infer<typeof ReportStatus>;
export const ReportMistake = z.object({ text: z.string().trim().min(5).max(1_000) });
export const CloseReport = z.object({
  outcome: z.enum(["fixed", "not_a_mistake"]),
  note: optionalText(500),
});
export const ReportQuery = PageQuery.extend({ status: ReportStatus.default("open") });
export interface RaceReport {
  id: string;
  editionId: string;
  editionTitle: string;
  text: string;
  status: ReportStatus;
  note: string | null;
  createdAt: string;
}
/** Listed, upcoming races, the longest unchecked first. */
export interface CheckItem {
  id: string;
  slug: string;
  title: string;
  startDate: string | null;
  expectedMonth: string | null;
  checkedAt: string | null;
  openReports: number;
}
export type EditionListItem = Pick<
  Edition,
  | "id"
  | "slug"
  | "title"
  | "sport"
  | "startDate"
  | "endDate"
  | "expectedMonth"
  | "banner"
  | "racePackStartsOn"
  | "racePackEndsOn"
  | "city"
  | "province"
  | "country"
  | "registrationOpensOn"
  | "registrationClosesOn"
  | "eventStatus"
  | "publishStatus"
> & {
  rowNames: string[];
  feeFrom: number | null;
  currency: string | null;
  phases: Pick<Phase, "id" | "name" | "opensOn" | "closesOn">[];
  picture: string | null;
  /** How many runners have it in My races. */
  saves: number;
};
