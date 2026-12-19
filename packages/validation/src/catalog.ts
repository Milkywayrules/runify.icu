import { z } from "zod";
import { CalendarDate, optionalText, PageQuery, RaceLink } from "./common";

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

export const EditionFields = z.object({
  title: z.string().trim().min(3).max(160),
  sport: Sport,
  startDate: CalendarDate.nullable(),
  endDate: CalendarDate.nullable(),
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
  eventStatus: EventStatus,
  links: Links,
});

/** Cross-field rules, applied to the merged record so partial updates are checked too. */
export function editionProblems(e: {
  startDate: string | null;
  endDate: string | null;
  registrationOpensOn: string | null;
  registrationClosesOn: string | null;
  racePackStartsOn: string | null;
  racePackEndsOn: string | null;
}): Record<string, string> {
  const problems: Record<string, string> = {};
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
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm")
    .nullable(),
  cutoffMinutes: z.number().int().positive().max(20_160).nullable(),
  description: optionalText(5_000),
  benefits: Benefits,
  links: Links,
});
export function categoryRowProblems(row: {
  feeMin: number | null;
  feeMax: number | null;
}): Record<string, string> {
  return row.feeMin !== null && row.feeMax !== null && row.feeMax < row.feeMin
    ? { feeMax: "Must be at least the lowest fee" }
    : {};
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
  from: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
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
});
export type Edition = z.infer<typeof Edition>;

/** Detail shape; public callers only ever receive published rows. */
export interface EditionDetail extends Edition {
  rows: CategoryRow[];
}
export type EditionListItem = Pick<
  Edition,
  | "id"
  | "slug"
  | "title"
  | "sport"
  | "startDate"
  | "endDate"
  | "city"
  | "province"
  | "country"
  | "registrationOpensOn"
  | "registrationClosesOn"
  | "eventStatus"
  | "publishStatus"
> & { rowNames: string[]; feeFrom: number | null; currency: string | null };
