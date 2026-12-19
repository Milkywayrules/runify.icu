import { z } from "zod";
import type { CategoryRow, Edition } from "./catalog";
import { optionalText, Uuid } from "./common";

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
  })
  .partial();
export type UpdateEntry = z.infer<typeof UpdateEntry>;

export const ScheduleQuery = z.object({ visibility: HubVisibility.default("active") });

export interface ScheduleEntry {
  id: string;
  runnerStatus: RunnerStatus;
  priority: Priority | null;
  notes: string | null;
  hubVisibility: HubVisibility;
  createdAt: string;
  /** Live catalog values, joined on read. */
  row: CategoryRow;
  edition: Omit<Edition, "description" | "organizerName" | "racePackInfo" | "updatedAt">;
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
