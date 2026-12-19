import { useEffect, useState } from "react";
import { jakartaToday } from "@/lib/today";

/** Today in Jakarta. Null until mounted: the page may have been rendered before midnight. */
export function useToday() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(jakartaToday()), []);
  return today;
}
