import type { HubVisibility } from "@runify/validation";
import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";
import { entriesKey, summaryKey } from "../keys";

/** All saved races, not of one year. The keys are shared with the race page. */
export function useSeason({ enabled = true } = {}) {
  const list = (visibility: HubVisibility) => ({
    queryKey: entriesKey(visibility),
    queryFn: () => unwrap(api.race.schedule.get({ query: { visibility } })),
    enabled,
  });
  const active = useQuery(list("active"));
  const archived = useQuery(list("archived"));
  const summary = useQuery({
    queryKey: summaryKey,
    queryFn: () => unwrap(api.race.schedule.summary.get()),
    enabled,
  });
  return { active, archived, clashes: summary.data?.clashes ?? [] };
}
