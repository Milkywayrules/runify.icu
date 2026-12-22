import type { ScheduleEntry } from "@runify/validation";
import dayjs from "dayjs";
import { formatSpan } from "@/lib/format";
import { racePackOf } from "../my-races/year";

export interface Todo {
  text: string;
  done: boolean;
}

const day = (date: string) => dayjs(date).format("D MMMM");

/** What is left before race day. Empty when nothing is. */
export function todosOf(entry: ScheduleEntry, today: string): Todo[] {
  const { edition, runnerStatus } = entry;
  if (edition.eventStatus !== "scheduled") return [];
  const registered = runnerStatus === "registered";
  const pack = racePackOf(entry);
  const todos = [
    { text: registered ? "Registered" : registerText(edition, today), done: registered },
  ];
  if (pack && pack.end >= today) {
    const days = formatSpan(pack.start, pack.end).replace(/ \d{4}$/, "");
    todos.push({ text: `Collect race pack, ${days}`, done: false });
  }
  return todos.some((todo) => !todo.done) ? todos : [];
}

function registerText(
  { registrationOpensOn: opens, registrationClosesOn: closes }: ScheduleEntry["edition"],
  today: string,
) {
  if (opens && opens > today) return `Register from ${day(opens)}`;
  if (closes && closes < today) return "Registration has closed";
  return closes ? `Register by ${day(closes)}` : "Register";
}
