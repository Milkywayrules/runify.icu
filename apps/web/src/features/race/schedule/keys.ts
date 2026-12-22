import type { HubVisibility } from "@runify/validation";

export const scheduleKey = ["schedule"] as const;
export const entriesKey = (visibility: HubVisibility) =>
  [...scheduleKey, "entries", visibility] as const;
export const summaryKey = [...scheduleKey, "summary"] as const;
export const feedKey = [...scheduleKey, "feed"] as const;
export const medalsKey = [...scheduleKey, "medals"] as const;
