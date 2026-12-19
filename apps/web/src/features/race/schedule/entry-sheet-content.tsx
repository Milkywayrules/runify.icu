import type { ScheduleEntry } from "@runify/validation";
import { EntryParts } from "./entry-parts";

/** My stuff for one entry inside a sheet, which names the race and the distance itself. */
export function EntrySheetContent({ entry }: { entry: ScheduleEntry }) {
  return (
    <div data-plain>
      <EntryParts entry={entry} />
    </div>
  );
}
