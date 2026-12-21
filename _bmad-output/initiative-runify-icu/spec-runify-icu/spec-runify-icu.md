---
id: SPEC-runify-icu
companions:
  - rbac.md
  - entity-status-and-audit.md
  - catalog-content-rules.md
  - events-notifications.md
  - ops-bootstrap.md
  - stack.md
  - glossary.md
  - ../architecture-runify-icu/architecture-runify-icu.md
  - ../architecture-runify-icu/namespaces.md
  - ../brief-runify-icu/diagrams.md
  - ../../../DESIGN.md
  - ../../../EXPERIENCE.md
sources:
  - ../brief-runify-icu/brief-runify-icu.md
  - ../brief-runify-icu/addendum.md
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# runify.icu — product spec

CAP-1 to CAP-13 are v1, frozen at tag `v1.0.0-rc.1`. CAP-14 to CAP-27 are v2.0.

## Why

Multi-race planners lose time to scattered discovery and spreadsheet calendars because no single web hub ties **what they signed up for** to **curated, live race masterdata**. runify.icu v1 is a **mandate to meet** that wedge: a **web-only**, catalog-first private schedule with **login**, **RBAC**, **in-app editorial**, and **scoped change awareness** — without integrations, social layers, or checkout. The force is operational: replace manual tracking for serious planners before expanding the runner journey.

## Capabilities

- **CAP-1**
  - **intent:** Anyone can browse **published** catalog event editions and **category rows** (distances, fees, links, edition metadata) without logging in.
  - **success:** An unauthenticated client lists and opens detail only for rows with `publish_status = published`; draft and unpublished rows are absent from public routes and APIs.

- **CAP-2**
  - **intent:** Users can sign in and maintain a session using **email/password**, **magic link** or, where the server is set up for it, **Google** (login auth only).
  - **success:** Protected routes reject anonymous callers; a password account gets no session until its email is verified; magic-link, verification and reset emails are actually delivered over SMTP; Google shows only when both of its settings are present, joins an existing account only when both sides confirmed the address, and none of its tokens are stored; activity providers are not login methods.

- **CAP-3**
  - **intent:** Logged-in runners add **catalog category rows** to a **private** schedule, see **live** catalog field values on hub list/cards, and attach personal **status**, **notes**, and **hub visibility** per entry.
  - **success:** Hub UI shows live catalog-backed fields (not link-only stubs); entries cannot reference free-text races; an unpublished or cancelled race stays on its owner's hub with a badge; entries move **active ⇄ archived** and are physically deleted **only from archived** (see [`entity-status-and-audit.md`](entity-status-and-audit.md) and [`../brief-runify-icu/diagrams.md`](../brief-runify-icu/diagrams.md)).

- **CAP-4**
  - **intent:** The system enforces **RBAC** for **runner**, **race_admin**, and **platform_super_admin** on every mutating operation.
  - **success:** Behavior matches [`rbac.md`](rbac.md); `race_admin` editorial work stays under `race/*`; `platform_super_admin` work stays under `ops/*` and does not replace catalog CRUD.

- **CAP-5**
  - **intent:** **Race admins** create and maintain catalog **event editions** and **category rows** in-app, including **publish** workflow — not via direct DB seeding as the normal path.
  - **success:** A race admin creates or updates an edition with multiple category rows without database access; `publish_status` controls public visibility; publish gate and field content rules per [`catalog-content-rules.md`](catalog-content-rules.md).

- **CAP-6**
  - **intent:** Runners **suggest** races via a form; **race admins** verify and **publish** accepted suggestions into the catalog.
  - **success:** At least one suggestion traverses **submitted → in_review → accepted** (catalog row created/updated) or **rejected** with `workflow_status` recorded per [`entity-status-and-audit.md`](entity-status-and-audit.md).

- **CAP-7**
  - **intent:** When catalog data changes on a **category row** or its **event edition** saved on a runner’s active schedule, the schedule reflects the change immediately (live join) and **only runners with an active save** receive **in-app** notification of the change.
  - **success:** Domain API emits a **scoped** event (see [`events-notifications.md`](events-notifications.md)); notification module ingests and delivers to per-user inbox; **no** app-wide “catalog updated” broadcast; catalog/schedule code does not own templates, inbox, or delivery logic.

- **CAP-8**
  - **intent:** **Platform super-admins** manage accounts, role assignment, and platform configuration through the **ops** namespace.
  - **success:** Super-admin can assign roles and change platform settings; catalog editorial remains the responsibility of **race_admin** under **race**, not ops; the last remaining super-admin cannot be demoted.

- **CAP-9**
  - **intent:** The catalog covers **multisport** races as well as running, so one hub holds a runner's triathlon and marathon season.
  - **success:** A race admin publishes a sprint triathlon whose category row lists ordered swim, bike and run legs with distances; the public catalog filters by sport and shows the legs.

- **CAP-10**
  - **intent:** Runners see their saved races in the calendar app they already use.
  - **success:** A private ICS URL lists the runner's active, dated entries, reflects live catalog data, and stops working as soon as the runner revokes or regenerates it.

- **CAP-11**
  - **intent:** The hub reads as a **season**, not a list: what is next, what clashes, what closes soon, what it costs.
  - **success:** The hub shows a countdown to the next race, entries grouped by month, an A/B/C priority per entry, a warning when two active races are on overlapping or near dates, upcoming registration deadlines, and an entry-fee total per currency.

- **CAP-12**
  - **intent:** Runners know where and when to collect their race pack, whether someone else can collect it, and what the entry fee includes.
  - **success:** A race admin enters collection dates, venue, "can someone else collect it" (yes, no, not stated) and details per edition and benefits per category; the public race page shows them; a change alerts everyone with an active save.

- **CAP-13**
  - **intent:** Runners are reminded as race day approaches, in a tone that fits the moment.
  - **success:** An active `planned` or `registered` entry for a scheduled, published race produces one inbox reminder at 30 (motivate), 14 (keep momentum), 7 (calm and focus) and 3 days (race pack, gear, transport), counted in Asia/Jakarta, never twice for the same date.

- **CAP-14**
  - **intent:** Every change to the catalog, to roles and to platform switches leaves a permanent record of who changed what.
  - **success:** Creating, editing, listing, hiding, importing or deleting a race or category, reviewing a suggestion, changing a role and changing a switch each add one record with actor, time, old and new values, in the same transaction; the database refuses to change or remove a record. There is no screen yet.

- **CAP-15**
  - **intent:** A race admin loads many races at once from a file that an AI agent or a person prepared.
  - **success:** The admin uploads a JSON file of up to 200 races, sees per race whether it is ready, a possible duplicate or wrong and why, and creates the chosen ones as drafts; nothing is ever published by an import; every imported race keeps its source link; a documented format and a machine-readable schema exist for the agent.

- **CAP-16**
  - **intent:** Entering a race is easy enough to do often.
  - **success:** The form is split in steps the admin can open in any order; a draft saves itself while typing and can be left unfinished at any point; a race that is or was listed is saved only on purpose, because savers are told; the country comes from a list with flags, Indonesian provinces and cities from fixed lists.

- **CAP-17**
  - **intent:** The app looks and behaves as approved in the prototype, with a personal Home.
  - **success:** Screens follow `DESIGN.md` and `EXPERIENCE.md`; Home shows the runner's next races and what needs doing; My races shows one year at a time with a year switch; light and dark pass a look at 390 and 1280 px.

- **CAP-18**
  - **intent:** Every race has a picture without anyone uploading one.
  - **success:** The same race name gives the same banner on every page; an admin can change scene, colours, whether the name shows, or ask for another one, and sees it before saving.

- **CAP-19**
  - **intent:** A race can describe registration in phases and race pack collection per distance.
  - **success:** An admin enters phases with name, dates, and price and quota per category, and collection dates per category; the race page shows them as sub-points; the overall registration dates and the lowest and highest fee follow from the phases.

- **CAP-20**
  - **intent:** Runners see dates on a calendar, and races without an exact date still have a place in the year.
  - **success:** The race page, My races and Races each offer a month calendar where overlapping race days, race packs and registration phases stay readable; a race can say "around July 2028" and is then sorted and filtered by that month and has no countdown.

- **CAP-21**
  - **intent:** Runners do not miss a sale for a race they saved.
  - **success:** A runner with an active `planned` entry gets one inbox message the day before a phase opens, on the day it opens, and 3 days before it closes, counted in Asia/Jakarta, never twice for the same phase, moment and date; a race without phases uses its overall dates.

- **CAP-22**
  - **intent:** A finished race feels finished.
  - **success:** From race day on, the runner can save a finish time; the entry becomes `completed` and a large stamp with name, time, distance and date lies across the banner on the race page and in My races; removing the time removes the stamp.

- **CAP-23**
  - **intent:** Files are stored behind one interface, so the place can change without touching features.
  - **success:** With no bucket configured, files land on disk; with bucket settings, the same tests and features use an S3-compatible bucket; no feature imports a storage vendor. An admin adds a picture and up to 8 photos with a source note to a race, and the public sees them only while the race is listed.

- **CAP-24**
  - **intent:** A runner keeps the papers of a race with the race, only as long as needed.
  - **success:** The owner of an entry, and nobody else, adds, opens and deletes up to 10 files (PDF, JPEG, PNG, WebP, 10 MB each, 500 MB for all files of one runner); the day after the race one message asks for what is still empty and what to do with the files; "keep" stops the questions; without an answer a reminder comes on day 7 and the files are deleted on day 30, with the date named in both messages. From the day after the race no papers can be added. The papers stand first in My stuff while the race is ahead and while the question waits for an answer, and last after that.

- **CAP-25**
  - **intent:** A finished race keeps its memories for good.
  - **success:** On a finished entry the owner adds a certificate, a medal picture, up to 10 photos, a story of up to 2 000 characters, and links to official results and photo album; these are never deleted by a timer; a medal wall shows every medal by year.

- **CAP-26**
  - **intent:** Important news about a race reaches its savers in one place.
  - **success:** An admin posts a short dated notice on a listed race; it shows on the race page, newest first, and reaches every active saver once; the admin can take it down.

- **CAP-27**
  - **intent:** Runners can tell how fresh the details are and help correct them.
  - **success:** "Still correct" sets the checked time that the race page shows and sends no notice; admins see listed, upcoming races ordered by the oldest check; a signed-in runner reports a mistake with a short text; an admin closes it as fixed or not a mistake, and the runner is told.

- **CAP-28**
  - **intent:** People can learn what runify does, in their own time, and again whenever they want.
  - **success:** Home shows a runner a start list ticked off by what they really did, which can be skipped and brought back; a short tour goes through each feature and can be left at any step; a public guide page explains the same features in text and is reachable from the account menu. The tour never opens by itself.

## Constraints

- **Stack and client contract** are fixed in [`stack.md`](stack.md) and architecture **AD-1**, **AD-7** — Pages Router web, Elysia API, Eden Treaty, Zod-only shared validation, Drizzle + PostgreSQL, better-auth, Bun for API/notification services, Node for Next production.
- **Module boundaries** follow **AD-2**, **AD-9**, **AD-10** and [`../architecture-runify-icu/namespaces.md`](../architecture-runify-icu/namespaces.md): `race`, `account`, `ops` on server/web; `apps/notifications` separate; **Biome** + **dependency-cruiser** via `turbo run lint`; **MUST NOT** add tRPC or App Router as primary surfaces.
- **Notification isolation** (**AD-3**, **AD-4**): catalog/schedule **MUST** publish scoped domain events through `packages/events` (or equivalent thin adapter); **MUST NOT** implement inbox, templates, or channel dispatch inside race feature modules. Notification persistence **MAY** share Postgres but **MUST** use a **separate schema or table namespace** with no cross-schema FKs except stable external ids (`user_id`, `catalog_category_row_id`).
- **Data model** (**AD-5**): every persistent table **MUST** include audit columns and orthogonal status fields as named in [`entity-status-and-audit.md`](entity-status-and-audit.md); **MUST NOT** overload a single `status` enum across publish, workflow, and hub concerns.
- **Public ids**: **UUID v7** (RFC 9562) stored as Postgres `uuid` for all externally exposed entity identifiers (**MUST NOT** use int serials or opaque v4-only policy without time order). See [`stack.md`](stack.md).
- **Schedule integrity**: schedule entries **MUST** reference catalog **category rows** only; **MUST NOT** allow detached free-text races.
- **Private files** **MUST** be served only by `apps/server` after an owner check, never by a public bucket address; the type is read from the file's content, not its name.
- **History** (**AD-13**): one module owns the audit trail; other modules **MUST** write through its entry and **MUST NOT** touch its table.
- **Notices:** one change made by an admin **MUST** produce at most one notice per runner, derived fields included.
- **v1 scope fence** (**AD-8**): **MUST NOT** ship Strava/Garmin/Coros sync, public profile URLs, groups, share-card pipelines, organizer registration/checkout, or coaching features in v1.

## Non-goals

- Activity **integrations** (Strava, Garmin, Coros), also as a way to sign in.
- **Public runner profile**, **groups**, and **share cards**.
- **Official registration or payments** on runify.
- **Email change notices** (in-app first; email **MAY** follow without changing the event contract). Auth email is in scope.
- Treating **developer DB seeding** as the primary catalog editorial workflow.
- In v2.0: ID card storage, email alerts, an audit trail screen, an activity log, CSV import.

## Success signal

A runner adds at least one **catalog category row** to their private schedule, returns to the hub and sees **live catalog-backed details** plus their status/notes **without** visiting the organizer site for that information; a race admin maintains a multi-row edition in-app; one suggestion completes **submit → review → publish**; a catalog edit on a saved row updates the hub immediately and produces an **in-app notice only for savers** of that row.

## Assumptions

- In-app is the only v1 channel for **change notices**; **auth email** is separate and required (CAP-2).
- **CAP-9**, **CAP-10**, **CAP-11** are tech-lead additions, confirmed by the PO on 2026-12-19. **CAP-12** and **CAP-13** were requested by the PO the same day.
- UI copy is English (PO, 2026-12-19); fees default to IDR; default timezone is Asia/Jakarta.

- v2.0 scope: PO, 2026-12-19, and later the same day everything once planned as v2.1 and v2.2, in one release candidate. The PO is away until `v2.0.0-rc.1`; smaller choices are the tech lead's and are logged in the memlog.

## Open Questions

- Production SMTP provider and sender domain (any SMTP works). PO 2026-12-19: none for now; MUST NOT block development or tests, which write mail to `.data/mail`.
