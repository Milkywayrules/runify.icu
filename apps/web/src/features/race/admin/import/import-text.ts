export const MAX_FILE_BYTES = 2 * 1024 * 1024;

export const AGENT_PROMPT = `Read the race information I give you and write one JSON file for runify.icu: a single object with a "races" list, at most 200 races.
Rules:
- Output only the JSON, nothing before or after it.
- Required per race: title, sport, sourceUrl (the page the facts come from).
- sport is one of: running, trail_running, triathlon, duathlon, aquathlon, cycling, swimming.
- Never invent facts. When the source does not say it, leave the field out.
- Money is whole rupiah as a number (250000). Dates are YYYY-MM-DD. When only a month is known, use expectedMonth as YYYY-MM and leave startDate out.
- Categories go in "categories", each with a "name" and, where known, distanceMeters, startTime (HH:mm) and cutoffMinutes.
- Registration phases go in "phases" (name, opensOn, closesOn). Prices name the category: {"category": "10K", "fee": 250000, "quota": 500}.
- For a triathlon, duathlon or aquathlon give each category its "legs": {"discipline": "swim" | "bike" | "run", "distanceMeters": 750}.
- Write Indonesian city and province names in Indonesian spelling.
- Use only fields from this description. An unknown field makes the race wrong.`;

export const EXAMPLE_FILE = {
  races: [
    {
      title: "Contoh Jakarta Marathon 2099",
      sport: "running",
      startDate: "2099-10-25",
      city: "Jakarta",
      province: "DKI Jakarta",
      country: "ID",
      sourceUrl: "https://example.com/jakarta-marathon/info",
      phases: [
        {
          name: "Early bird",
          opensOn: "2099-05-01",
          closesOn: "2099-06-30",
          prices: [{ category: "10K", fee: 250000, quota: 1000 }],
        },
      ],
      categories: [{ name: "10K", distanceMeters: 10000, startTime: "05:30" }],
    },
    {
      title: "Contoh Bali Triathlon 2099",
      sport: "triathlon",
      expectedMonth: "2099-08",
      city: "Denpasar",
      province: "Bali",
      sourceUrl: "https://example.com/bali-triathlon",
      categories: [
        {
          name: "Sprint",
          legs: [
            { discipline: "swim", distanceMeters: 750 },
            { discipline: "bike", distanceMeters: 20000 },
            { discipline: "run", distanceMeters: 5000 },
          ],
        },
      ],
    },
  ],
};

/** The pasted or loaded text as a list of races, or a plain sentence saying what is wrong. */
export function readRaces(text: string): { races: unknown[] } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: "This is not JSON. Check that the text is the whole file." };
  }
  const races = (parsed as { races?: unknown } | null)?.races;
  if (!Array.isArray(races)) return { error: 'The file needs a "races" list.' };
  if (races.length === 0) return { error: "The file has no races." };
  if (races.length > 200) return { error: "The file has more than 200 races. Split it." };
  return { races };
}
