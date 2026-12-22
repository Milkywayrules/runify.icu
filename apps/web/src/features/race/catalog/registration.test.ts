import { describe, expect, test } from "bun:test";
import { moneyRange, shortMoney } from "@/lib/money";
import { phasesFor, registrationNote } from "./registration";

const race = {
  registrationOpensOn: null as string | null,
  registrationClosesOn: null as string | null,
  eventStatus: "scheduled" as const,
  startDate: "2027-12-19",
  endDate: null,
  phases: [] as { name: string; opensOn: string; closesOn: string | null }[],
};
const phases = [
  { name: "Early bird", opensOn: "2027-05-01", closesOn: "2027-05-31" },
  { name: "Regular", opensOn: "2027-07-01", closesOn: "2027-11-30" },
];
const text = (change: Partial<typeof race>, today: string) =>
  registrationNote({ ...race, ...change }, today)?.text;

describe("registrationNote", () => {
  const window = { registrationOpensOn: "2027-05-01", registrationClosesOn: "2027-11-30" };

  test("says when it opens, until when it is open, and that it is closed", () => {
    expect(text(window, "2027-01-04")).toBe("Registration opens 1 May");
    expect(text(window, "2027-04-30")).toBe("Registration opens tomorrow");
    expect(text(window, "2027-05-01")).toBe("Registration open until 30 Nov");
    expect(text(window, "2027-11-30")).toBe("Registration closes today");
    expect(text(window, "2027-12-01")).toBe("Registration closed");
  });
  test("writes the year of a date that is far away", () => {
    expect(text(window, "2026-05-01")).toBe("Registration opens 1 May 2027");
  });
  test("does not claim it is open when only the closing date is known", () => {
    const note = registrationNote({ ...race, registrationClosesOn: "2027-06-10" }, "2027-06-01");
    expect(note).toEqual({ text: "Registration closes 10 Jun", state: "coming", soon: true });
  });
  test("names the phase, also in the gap between two", () => {
    const all = { ...window, phases };
    expect(text(all, "2027-05-10")).toBe("Early bird open until 31 May");
    expect(text(all, "2027-06-10")).toBe("Regular opens 1 Jul");
    expect(text(all, "2027-12-01")).toBe("Registration closed");
  });
  test("of two phases at once, the one that ends first", () => {
    const both = [{ name: "Members", opensOn: "2027-05-01", closesOn: null }, ...phases];
    expect(text({ phases: both }, "2027-05-10")).toBe("Early bird open until 31 May");
    expect(text({ phases: both }, "2027-06-10")).toBe("Members open");
  });
  test("nothing to say when cancelled or unknown, closed once the race is over", () => {
    expect(registrationNote({ ...race, ...window, eventStatus: "cancelled" }, "2027-06-01")).toBe(
      null,
    );
    expect(registrationNote(race, "2027-06-01")).toBe(null);
    expect(text({ registrationOpensOn: "2027-05-01" }, "2027-12-20")).toBe("Registration closed");
  });
});

test("phases without prices sell every distance, others only their own", () => {
  const one = { id: "1", name: "A", opensOn: "2027-01-01", closesOn: null, prices: [] };
  const two = { ...one, id: "2", prices: [{ categoryRowId: "half", fee: 1, quota: null }] };
  expect(phasesFor([one, two], "half")).toEqual([one, two]);
  expect(phasesFor([one, two], "10k")).toEqual([one]);
});

test("money is short and never rounded", () => {
  expect(shortMoney(350_000, "IDR")).toBe("Rp350K");
  expect(shortMoney(1_400_000, "IDR")).toBe("Rp1.4M");
  expect(shortMoney(1_234_500, "IDR")).toBe("Rp1,234,500");
  expect(shortMoney(45, "USD")).toBe("USD 45");
  expect(moneyRange([425_000, null, 275_000], "IDR")).toBe("Rp275K to Rp425K");
  expect(moneyRange([0, 0], "IDR")).toBe("Free");
  expect(moneyRange([null], "IDR")).toBe(null);
});
