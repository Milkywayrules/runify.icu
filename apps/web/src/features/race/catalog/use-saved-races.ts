import { useMemo } from "react";
import { useActiveEntries } from "@/features/race/schedule";

/** Ids of the races in the runner's active list. Shares its key, and so its answer, with My races. */
export function useSavedRaces(): ReadonlySet<string> {
  const { data } = useActiveEntries();
  return useMemo(() => new Set(data?.map((entry) => entry.edition.id)), [data]);
}
