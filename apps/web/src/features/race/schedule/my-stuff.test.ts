import { describe, expect, test } from "bun:test";
import { MAX_FILE_BYTES, type ScheduleEntry } from "@runify/validation";
import { parseFinishTime } from "@/lib/format";
import {
  isOver,
  isRaceDayOrLater,
  papersFate,
  papersWait,
  toAddress,
  typeTime,
} from "./after-race";
import { formatSize, roomFor, sizeProblem, typeProblem } from "./file-rules";

const race = { startDate: "2027-06-05", endDate: null, eventStatus: "scheduled" as const };

describe("race day", () => {
  test("starts on the day itself", () => {
    expect(isRaceDayOrLater(race, "2027-06-04")).toBe(false);
    expect(isRaceDayOrLater(race, "2027-06-05")).toBe(true);
    expect(isRaceDayOrLater(race, null)).toBe(false);
    expect(isRaceDayOrLater({ ...race, startDate: null }, "2027-06-05")).toBe(false);
    expect(isRaceDayOrLater({ ...race, eventStatus: "postponed" }, "2027-06-06")).toBe(false);
  });
});

describe("typing a time", () => {
  test("puts the colons in, however it is typed", () => {
    const seen: string[] = [];
    for (const digit of "20841") seen.push(typeTime((seen.at(-1) ?? "") + digit));
    expect(seen).toEqual(["2", "20", "2:08", "20:84", "2:08:41"]);
    expect(typeTime("2:08:41")).toBe("2:08:41");
    expect(typeTime("45:30")).toBe("45:30");
    expect(typeTime("2.08.41x")).toBe("2:08:41");
    expect(typeTime("1234567")).toBe("123:45:67");
    expect(typeTime("")).toBe("");
  });
  test("gives what the shared parser reads", () => {
    expect(parseFinishTime(typeTime("20841"))).toBe(7_721);
    expect(parseFinishTime(typeTime("4530"))).toBe(2_730);
  });
});

test("an address without its first part gets one", () => {
  expect(toAddress(" photos.example.com/1 ")).toBe("https://photos.example.com/1");
  expect(toAddress("http://a.example")).toBe("http://a.example");
  expect(toAddress("javascript:alert(1)")).toBe("javascript:alert(1)");
  expect(toAddress("  ")).toBeNull();
});

describe("what happens to race papers", () => {
  test("a race is over the day after its last day", () => {
    expect(isOver(race, "2027-06-05")).toBe(false);
    expect(isOver(race, "2027-06-06")).toBe(true);
    expect(isOver({ ...race, endDate: "2027-06-06" }, "2027-06-06")).toBe(false);
    expect(isOver({ ...race, eventStatus: "cancelled" }, "2027-06-06")).toBe(false);
    expect(isOver({ ...race, startDate: null }, "2027-06-06")).toBe(false);
  });
  test("the question waits until it is answered", () => {
    const file = { id: "1", kind: "paper" as const } as ScheduleEntry["files"][number];
    const open = {
      runnerStatus: "completed" as const,
      keepFiles: false,
      files: [file],
      edition: race,
    };
    expect(papersWait(open, "2027-06-06")).toBe(true);
    expect(papersWait(open, "2027-06-05")).toBe(false);
    expect(papersWait({ ...open, keepFiles: true }, "2027-06-06")).toBe(false);
    expect(papersWait({ ...open, runnerStatus: "skipped" }, "2027-06-06")).toBe(false);
    expect(papersWait({ ...open, files: [{ ...file, kind: "medal" }] }, "2027-06-06")).toBe(false);
  });
  const entry = { runnerStatus: "registered" as const, keepFiles: false, edition: race };
  const text = (change: object, today: string) => papersFate({ ...entry, ...change }, today).text;
  test("before, after and long after the race", () => {
    expect(text({}, "2027-06-05")).toContain("about 30 days after the race");
    expect(text({}, "2027-06-06")).toContain("around 5 July 2027");
    expect(text({}, "2027-08-01")).toContain("soon");
    expect(text({ edition: { ...race, endDate: "2027-06-07" } }, "2027-06-07")).toContain("about");
    expect(text({ edition: { ...race, startDate: null } }, "2027-06-07")).toContain("about");
  });
  test("kept by choice, or because no timer runs", () => {
    expect(papersFate({ ...entry, keepFiles: true }, "2027-06-06")).toEqual({
      text: "These files stay until you delete them.",
      kept: false,
    });
    expect(papersFate({ ...entry, runnerStatus: "skipped" }, "2027-06-06").kept).toBe(true);
    const cancelled = { ...entry, edition: { ...race, eventStatus: "cancelled" as const } };
    expect(papersFate(cancelled, "2027-06-06").kept).toBe(true);
  });
});

describe("files", () => {
  test("types per kind", () => {
    expect(typeProblem("application/pdf", "paper")).toBeNull();
    expect(typeProblem("application/pdf", "medal")).not.toBeNull();
    expect(typeProblem("image/heic", "photo")).not.toBeNull();
    expect(typeProblem("", "paper")).not.toBeNull();
  });
  test("sizes", () => {
    expect(sizeProblem(MAX_FILE_BYTES)).toBeNull();
    expect(sizeProblem(MAX_FILE_BYTES + 1)).not.toBeNull();
    expect(sizeProblem(0)).not.toBeNull();
    expect(formatSize(10)).toBe("1 KB");
    expect(formatSize(1_300_000)).toBe("1.2 MB");
  });
  test("room left", () => {
    const papers = Array.from({ length: 9 }, () => ({ kind: "paper" as const }));
    expect(roomFor(papers, "paper")).toBe(1);
    expect(roomFor([...papers, ...papers], "paper")).toBe(0);
    expect(roomFor([{ kind: "medal" }], "medal")).toBe(1);
  });
});
