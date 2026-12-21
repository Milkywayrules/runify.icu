# Race import file

A JSON file that adds many races to runify.icu as **drafts**. An AI agent or a person prepares it; a race admin loads it at `/admin/races/import`. The page checks every race, shows which are ready, possible duplicates or wrong, and creates only the ones the admin ticks. An import never publishes anything.

- Machine-readable schema: [`races.schema.json`](./races.schema.json) (made from the code; `bun run docs:import-schema` rewrites it).
- Working example: [`example.json`](./example.json).
- Limits: 200 races per file, 2 MB, 30 categories per race, 12 phases per race.

## Shape

```json
{
  "races": [
    {
      "title": "Contoh Jakarta Marathon 2099",
      "sport": "running",
      "startDate": "2099-10-25",
      "city": "Jakarta",
      "province": "DKI Jakarta",
      "country": "ID",
      "racePackStartsOn": "2099-10-22",
      "racePackEndsOn": "2099-10-24",
      "phases": [
        {
          "name": "Early bird",
          "opensOn": "2099-05-01",
          "closesOn": "2099-06-30",
          "prices": [{ "category": "10K", "fee": 250000, "quota": 1000 }]
        }
      ],
      "sourceUrl": "https://example.com/jakarta-marathon/info",
      "categories": [
        { "name": "10K", "distanceMeters": 10000, "startTime": "05:30" }
      ]
    },
    {
      "title": "Contoh Bali Triathlon 2099",
      "sport": "triathlon",
      "expectedMonth": "2099-08",
      "city": "Denpasar",
      "province": "Bali",
      "sourceUrl": "https://example.com/bali-triathlon",
      "categories": [
        {
          "name": "Sprint",
          "legs": [
            { "discipline": "swim", "distanceMeters": 750 },
            { "discipline": "bike", "distanceMeters": 20000 },
            { "discipline": "run", "distanceMeters": 5000 }
          ]
        }
      ]
    }
  ]
}
```

The complete file, with more fields, is [`example.json`](./example.json).

## Fields of a race

Required: `title`, `sport`, `sourceUrl`. Everything else may be left out. Unknown fields are refused at every level, so a misspelled field is noticed.

| Field | Type | Notes |
| --- | --- | --- |
| `title` | text, 3 to 160 | Required. The name with the year, as the organizer writes it. |
| `sport` | `running`, `trail_running`, `triathlon`, `duathlon`, `aquathlon`, `cycling`, `swimming` | Required. |
| `sourceUrl` | http(s) link | Required. The page the facts come from. Kept on the race, never shown to runners. |
| `startDate`, `endDate` | `YYYY-MM-DD` | `endDate` needs `startDate` and is not before it. |
| `expectedMonth` | `YYYY-MM` | Use when no date is known yet. Leave out when `startDate` is set. |
| `timezone` | IANA name | For example `Asia/Jakarta`. |
| `venue`, `city`, `province` | text | Indonesian spelling of Indonesian places. |
| `country` | two letters | For example `ID`. |
| `organizerName` | text | |
| `description` | text, up to 10000 | Plain text. |
| `registrationOpensOn`, `registrationClosesOn` | `YYYY-MM-DD` | Overridden by `phases` when there are phases. |
| `racePackStartsOn`, `racePackEndsOn` | `YYYY-MM-DD` | Race pack collection; starts on or before the race's last day. |
| `racePackVenue`, `racePackInfo` | text | |
| `racePackProxy` | `allowed` or `not_allowed` | Leave out when the organizer does not say. |
| `eventStatus` | `scheduled`, `postponed`, `cancelled` | |
| `mapEmbedUrl` | Google Maps embed link | |
| `links` | list of `{kind, label, url}` | `kind`: `official`, `registration`, `social`, `results`, `other`. Up to 20. |
| `phases` | list, up to 12 | See below. |
| `categories` | list, up to 30 | See below. Names are unique, ignoring case. |

A phase: `name` and `opensOn` are required; `closesOn` is optional; `prices` is a list of `{category, fee, quota}` where `category` is the **name** of one of this race's categories, `fee` is whole rupiah and `quota` is a number of places. A category has one price per phase. The fee range of a category then follows from its phase prices.

A category: `name` is required. Optional: `distanceMeters`, `legs` (list of `{discipline: swim|bike|run, distanceMeters}`; the distance is their sum), `feeMin`, `feeMax` (whole rupiah, `feeMax` not below `feeMin`), `currency` (three letters), `raceDate` (`YYYY-MM-DD`, only for a race over several days: the one day this distance is run), `startTime` (`HH:mm`), `cutoffMinutes`, `description`, `benefits` (list of short texts), `links`, `racePackStartsOn`, `racePackEndsOn`.

## Rules

- **Never invent facts.** When the source does not say it, leave the field out. Do not guess a date, a fee or a distance.
- Money is whole rupiah, a number without dots, commas or "Rp": `250000`.
- Dates are `YYYY-MM-DD`. When only a month is known, use `expectedMonth` as `YYYY-MM` and no `startDate`.
- `sourceUrl` is the page the facts come from, not the home page of the organizer.
- Write Indonesian city and province names in Indonesian spelling (`Yogyakarta`, not `Jogja`; `DKI Jakarta`).
- One race is one edition in one year. A race held every year is a new entry each year.
- A race is a possible duplicate when a live race has the same title (ignoring case, punctuation and accents) in the same year, or the same `sourceUrl`. The admin decides whether to create it anyway.

## Prompt for an AI agent

The import page has a "Copy the AI prompt" button. An agent with access to this repo only needs this page and the schema.
