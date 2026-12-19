---
title: runify.icu v1 — catalog publish gate and field content rules
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

## Publish gate (what must exist to go `published`)

Loose required set — everything else **MAY** be empty at publish:

| Scope | Required for `publish_status = published` |
| --- | --- |
| **Event edition** | **Title** (non-empty, content rules below) |
| **Event edition or category row** | **At least one outbound link** (see links model) |

Category rows **MAY** publish with minimal data if edition title + link set exists at edition level, or row carries its own link(s) — implementer **MUST** ensure every **published** public row is reachable with **title + ≥1 valid link** somewhere the runner sees on detail/hub join.

Dates, fees, distance labels, descriptions, etc. are **optional** for publish in v1 unless a field’s content rule marks it required for a given form step (admin can save **draft** without them).

## Links model (1+)

Links are **not** a single URL field only. Admins **MAY** attach **one or more** labeled links per edition and/or category row, e.g.:

- official site
- Instagram / social
- ticketing / registration
- other (free label)

Each link entry **MUST** have: `label` (or typed enum + optional custom label), `url` (validated URL). **MUST** allow **≥1** link; no maximum in v1 beyond content rules.

## Content rules (primary spec concern)

Validation **MUST** live in **`packages/validation`** (Zod) and **MUST** be shared FE/BE.

For **every** catalog and suggestion field, define:

| Rule aspect | Requirement |
| --- | --- |
| **Type** | string, url, date, money, enum, etc. |
| **Max length** | explicit cap where string |
| **Format** | URL scheme allowlist, date parsing, fee decimal rules |
| **Trim / normalize** | e.g. strip trailing whitespace on titles |
| **Empty** | allowed or not **per field** (independent of publish gate) |

Publish gate checks **only** title + ≥1 link. **Content rules** gate what can be **saved** at each step (draft may allow partial; invalid formats **MUST NOT** persist).

Exact numeric limits and enums **MAY** be tightened in UX/`bmad-ux`; v1 **MUST** enforce at least URL + non-empty title rules on publish.

## Field list (v1)

Limits live in `packages/validation`; this table fixes the set.

| Event edition | Rule |
| --- | --- |
| `title` | required, trimmed, 3–160 |
| `slug` | derived from title, unique, stable after first publish |
| `sport` | `running`, `trail_running`, `triathlon`, `duathlon`, `aquathlon`, `cycling`, `swimming` |
| `start_date`, `end_date` | calendar dates, optional; missing renders as "Date TBA"; end ≥ start |
| `timezone` | IANA name, default `Asia/Jakarta` |
| `venue`, `city`, `province`, `country` | optional strings; country defaults to `ID` |
| `organizer_name`, `description` | optional; description plain text ≤ 10 000 |
| `registration_opens_on`, `registration_closes_on` | optional dates; close ≥ open |
| `expected_month` | optional `YYYY-MM`; only without a start date; cleared when a date is set |
| `phases` | 0–12 of `{id, name 1–60, opensOn, closesOn?, prices[]}`; a price is `{categoryRowId, fee?, quota?}` for a category of the same race; close ≥ open; names unique |
| `banner` | optional `{variant, scene?, palette?, showName}`; empty means derived from the title |
| `map_embed_url` | optional; only `https://www.google.com/maps/embed?...`. The form also accepts the whole HTML that Google Maps gives and keeps the address inside |
| `source_url` | optional link; admins only, never in public answers |
| `event_status`, `publish_status`, `links` | see entity-status and links model |

With phases, the server sets `registration_opens_on` to the first opening and `registration_closes_on` to the last closing (empty when a phase has no closing date). For a category with phase prices it sets `fee_min` and `fee_max` from them. Both are read-only in the form then.

| Category row | Rule |
| --- | --- |
| `name` | required, 1–80 (e.g. "Half Marathon", "Sprint") |
| `distance_meters` | optional positive integer; derived from legs when legs exist |
| `legs` | optional ordered list of `{discipline: swim\|bike\|run, distanceMeters}` (CAP-9) |
| `fee_min`, `fee_max`, `currency` | whole currency units; max ≥ min; currency defaults to `IDR` |
| `race_pack_starts_on`, `race_pack_ends_on` | optional; replace the race's collection dates for this category; same order rules |
| `start_time`, `cutoff_minutes`, `description`, `links`, `publish_status` | optional except status |

| Race suggestion | Rule |
| --- | --- |
| `event_name`, `link` | required |
| `sport`, `city`, `date_text`, `note` | optional |
| `review_note`, `edition_id` | set by admin; visible to the suggesting runner |

Links accept `https` and `http` only.

## Import file (CAP-15)

JSON `{ "races": [...] }`. A race has the edition fields in camelCase, a required `sourceUrl`, and `categories`. Phase prices name the category instead of an id. Unknown fields are refused, so a misspelled field is noticed. A race is a possible duplicate when a live race has the same title, ignoring case and punctuation, in the same year, or the same source link. Duplicates are skipped unless the admin ticks them.

## Launch catalog size

**Not a software requirement.** There is **no** mandated number of curated races at launch, start, or any milestone — editorial choice only. Engineering **MUST NOT** block ship on catalog count.

## Seeding policy (catalog and other data)

| Data | Production | Local / CI / staging |
| --- | --- | --- |
| **First `platform_super_admin`** | **Yes** — env bootstrap seeder (see [`ops-bootstrap.md`](ops-bootstrap.md)) | Same pattern or fixed dev email |
| **Catalog editions / rows** | **No** — race admins create content **in-app**; **MUST NOT** depend on a prod catalog seeder to launch | **Optional** — fixture seeder **MAY** load sample races for dev, E2E, demos; **MUST NOT** ship to prod as the editorial path |
| **RBAC role definitions** | **Migrations / code enum** — not a “data seeder” | Same |
| **Notification templates** | Owned by `apps/notifications`; default templates in **code or migration**, not manual CSV seed | Test fixtures **MAY** seed inbox samples |
| **Ordinary users** | Signup + ops role assignment | Factory/fixtures **MAY** create runner + race_admin test users |

**Summary:** you need **one** production seeder story (bootstrap super-admin). Catalog seed is **nice for development**, **not required** for production go-live.
