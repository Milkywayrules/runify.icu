import dayjs from "dayjs";
import { useEffect, useState } from "react";

/** Today as YYYY-MM-DD on the runner's clock. Null until mounted: the server may be in another day. */
export function useToday() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(dayjs().format("YYYY-MM-DD")), []);
  return today;
}
