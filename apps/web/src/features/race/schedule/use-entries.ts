import type { EntryFile, HubVisibility, ScheduleEntry, UpdateEntry } from "@runify/validation";
import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useMe } from "@/features/account";
import { api, unwrap } from "@/lib/api";
import { entriesKey, scheduleKey } from "./keys";
import { sayError } from "./notify";

const LISTS: HubVisibility[] = ["active", "archived"];

const entriesQuery = (visibility: HubVisibility) => ({
  queryKey: entriesKey(visibility),
  queryFn: () => unwrap(api.race.schedule.get({ query: { visibility } })),
});

/** The runner's active list. Not asked for unless the caller is a runner. */
export function useActiveEntries() {
  const { has } = useMe();
  return useQuery({ ...entriesQuery("active"), enabled: has("runner") });
}

/** The caller's entries of one race, active ones first. Empty when signed out. */
export function useMyEntries(editionId: string) {
  const { me, has } = useMe();
  const runner = has("runner");
  const active = useActiveEntries();
  const archived = useQuery({ ...entriesQuery("archived"), enabled: runner });
  const entries = useMemo(
    () =>
      runner
        ? [...(active.data ?? []), ...(archived.data ?? [])].filter(
            (entry) => entry.edition.id === editionId,
          )
        : [],
    [runner, active.data, archived.data, editionId],
  );
  return {
    entries,
    loading: me === undefined || (runner && (active.isPending || archived.isPending)),
    error: runner ? (active.error ?? archived.error) : null,
  };
}

/** Shows the answer of the server at once, in the list where the entry now belongs. */
function putEntry(client: QueryClient, entry: ScheduleEntry) {
  for (const visibility of LISTS)
    client.setQueryData<ScheduleEntry[]>(entriesKey(visibility), (list) => {
      if (!list) return list;
      if (visibility !== entry.hubVisibility) return list.filter((e) => e.id !== entry.id);
      return list.some((e) => e.id === entry.id)
        ? list.map((e) => (e.id === entry.id ? entry : e))
        : [...list, entry];
    });
}

export function changeFiles(
  client: QueryClient,
  entryId: string,
  change: (files: EntryFile[]) => EntryFile[],
) {
  for (const visibility of LISTS)
    client.setQueryData<ScheduleEntry[]>(entriesKey(visibility), (list) =>
      list?.map((e) => (e.id === entryId ? { ...e, files: change(e.files) } : e)),
    );
}

export function useSaveEntry(onSaved: (entry: ScheduleEntry) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (categoryRowId: string) => unwrap(api.race.schedule.post({ categoryRowId })),
    onSuccess: (entry) => {
      putEntry(client, entry);
      onSaved(entry);
    },
    onError: sayError,
    onSettled: () => {
      // Not waited for: the answer is on screen already.
      client.invalidateQueries({ queryKey: scheduleKey });
    },
  });
}

/** `quiet` leaves showing the error to the caller. */
export function useUpdateEntry(entryId: string, { quiet = false } = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (patch: UpdateEntry) => {
      // An older answer of the list must not land on top of this change.
      await client.cancelQueries({ queryKey: scheduleKey });
      return unwrap(api.race.schedule({ id: entryId }).patch(patch));
    },
    onSuccess: (entry) => putEntry(client, entry),
    onError: quiet ? undefined : sayError,
    onSettled: () => {
      client.invalidateQueries({ queryKey: scheduleKey });
    },
  });
}

export function useDeleteEntry(entryId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.race.schedule({ id: entryId }).delete()),
    onError: sayError,
    onSettled: () => client.invalidateQueries({ queryKey: scheduleKey }),
  });
}
