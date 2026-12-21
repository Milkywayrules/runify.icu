import { z } from "zod";
import type { CategoryRow, Edition } from "./catalog";
import { HttpUrl, optionalText, Uuid } from "./common";

export const RUNNER_STATUSES = ["planned", "registered", "completed", "dnf", "skipped"] as const;
export const RunnerStatus = z.enum(RUNNER_STATUSES);
export type RunnerStatus = z.infer<typeof RunnerStatus>;
export const PRIORITIES = ["A", "B", "C"] as const;
export const Priority = z.enum(PRIORITIES);
export type Priority = z.infer<typeof Priority>;
export const HUB_VISIBILITIES = ["active", "archived"] as const;
export const HubVisibility = z.enum(HUB_VISIBILITIES);
export type HubVisibility = z.infer<typeof HubVisibility>;

export const SaveEntry = z.object({ categoryRowId: Uuid });
export const UpdateEntry = z
  .object({
    runnerStatus: RunnerStatus,
    priority: Priority.nullable(),
    notes: optionalText(2_000),
    hubVisibility: HubVisibility,
    /** Only from race day on; sets the status to completed. */
    finishSeconds: z.number().int().min(1).max(604_800).nullable(),
    story: optionalText(2_000),
    resultsUrl: HttpUrl.nullable(),
    photosUrl: HttpUrl.nullable(),
    /** True stops the questions about race files and their deletion. */
    keepFiles: z.boolean(),
  })
  .partial();
export type UpdateEntry = z.infer<typeof UpdateEntry>;

export const ScheduleQuery = z.object({ visibility: HubVisibility.default("active") });

export const FILE_KINDS = ["paper", "certificate", "medal", "photo"] as const;
export const FileKind = z.enum(FILE_KINDS);
export type FileKind = z.infer<typeof FileKind>;
/** Papers go after the race; the other kinds are memories and stay. */
export const FILE_LIMITS: Record<FileKind, number> = {
  paper: 10,
  certificate: 1,
  medal: 1,
  photo: 10,
};
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** All files of one runner together, so one account cannot fill the storage. */
export const MAX_RUNNER_BYTES = 200 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const FILE_TYPES = [...IMAGE_TYPES, "application/pdf"] as const;
export interface EntryFile {
  id: string;
  kind: FileKind;
  name: string;
  contentType: string;
  size: number;
  url: string;
  createdAt: string;
}
export interface Medal {
  entryId: string;
  editionTitle: string;
  rowName: string;
  startDate: string;
  finishSeconds: number | null;
  url: string;
}

export interface ScheduleEntry {
  id: string;
  runnerStatus: RunnerStatus;
  priority: Priority | null;
  notes: string | null;
  hubVisibility: HubVisibility;
  finishSeconds: number | null;
  story: string | null;
  resultsUrl: string | null;
  photosUrl: string | null;
  keepFiles: boolean;
  files: EntryFile[];
  createdAt: string;
  /** Live catalog values, joined on read. */
  row: CategoryRow;
  edition: Omit<
    Edition,
    "description" | "organizerName" | "racePackInfo" | "updatedAt" | "sourceUrl"
  >;
  /** Address of the race's own picture, or null for the generated banner. */
  picture: string | null;
  /** False when the edition or row is no longer public. */
  listed: boolean;
}

/** Two active races closer than this many days are flagged. */
export const TIGHT_GAP_DAYS = 14;
export interface SeasonSummary {
  /** Next active, dated, not cancelled or postponed race from today on. */
  next: { entryId: string; title: string; date: string; daysUntil: number } | null;
  clashes: { entryIds: [string, string]; kind: "overlap" | "tight"; gapDays: number }[];
  deadlines: { entryId: string; title: string; closesOn: string; daysUntil: number }[];
  /** Sum of the lowest listed fee over active planned, registered, completed and dnf entries. */
  fees: { currency: string; total: number }[];
}
export interface CalendarFeed {
  /** Path on the web origin, or null when no feed is active. */
  path: string | null;
}
