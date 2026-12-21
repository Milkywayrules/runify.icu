---
title: runify.icu — shared language
type: spec-companion
spec: spec-runify-icu.md
status: live
---

# runify.icu — shared language

One word, one meaning, for the PO, the code and the agents. When a word here and a word in the code disagree, fix one of them.

## 1. The map

```mermaid
flowchart LR
  R[runify.icu] --> C[Catalog]
  R --> S[Season]
  R --> I[Inbox]
  R --> G[Suggestions]
  R --> P[People]
  C --> C1[Race, category, legs]
  C --> C2[Race pack, benefits, links]
  S --> S1[Entry, race status, priority, notes]
  S --> S2[Clash, calendar feed]
  I --> I1[Change alert, reminder, suggestion reply]
  P --> P1[Runner, race admin, super admin]
```

## 2. Product words

| Say | Means | Example | Name in code |
| --- | --- | --- | --- |
| **Catalog** | Every race on runify, kept by race admins | The Races page | `race/catalog` |
| **Race** | One event in one year | Jakarta Marathon 2027 | `event_edition` |
| **Category** | One distance you can enter in a race. This is what a runner saves | Half Marathon | `category_row` |
| **Leg** | One part of a multisport category | Swim 750 m | `legs` |
| **Race pack** | What a runner collects before race day: bib, jersey, chip | Collection 4 to 5 June | `race_pack_*` |
| **Benefits** | What the entry fee includes | Jersey, medal, insurance | `benefits` |
| **My races** | A runner's private list of saved categories | The My races page | `race/schedule` |
| **Season** | One calendar year of My races | 2027 | the year of `start_date` |
| **Phase** | One part of registration with its own dates and prices | Early bird | `phases` |
| **Expected month** | When a race without a date should happen | Around July 2028 | `expected_month` |
| **Banner** | The picture of a race, drawn from its name | | `banner` |
| **Stamp** | The mark on a race you finished | 2:08:41 | `finish_seconds` |
| **Registration alert** | Inbox message when a phase opens or is about to close | "Early bird opens tomorrow" | `schedule.registration.alert` |
| **Import** | Many draft races from one file | | `catalog/import` |
| **Race file** | A private paper for one race, deleted after it | Payment invoice | `entry_file`, kind `paper` |
| **Memory** | A private keepsake of a finished race, kept for good | Certificate, medal, photo, story | `entry_file`, kind `certificate`, `medal`, `photo` |
| **Medal wall** | All medals of a runner, by year | | `/my-races/medals` |
| **Notice** | Short dated news an admin posts on a race | "Start moved to the north gate" | `race_notice` |
| **Report** | A runner says a detail is wrong | | `race_report` |
| **Checked** | When an admin last confirmed the details | | `checked_at` |
| **Audit trail** | Permanent record of who changed what in the catalog and platform | | `history` |
| **Entry** | One saved category in My races | My Half Marathon in Jakarta | `schedule_entry` |
| **Clash** | Two different races on the same days, or less than 14 days apart. Two distances of one race are never a clash | Duathlon 8 Aug, trail 15 Aug | `clashes` |
| **Change alert** | Inbox message: something about a race you saved changed | "Start date: 5 Jun → 12 Jun" | `catalog.*.updated` |
| **Reminder** | Inbox message before race day, at 30, 14, 7 and 3 days | "7 days to Jakarta Marathon" | `schedule.race.reminder` |
| **Suggestion** | A race a runner asks us to add | "Please add Senja 10K" | `race_suggestion` |
| **Calendar feed** | Private link that shows My races in a calendar app | Google Calendar | `calendar_feed` |

## 3. People

| Role | Can | Gets it by | Name in code |
| --- | --- | --- | --- |
| **Visitor** | Browse races | Nothing, no account | none |
| **Runner** | Keep My races, get alerts, suggest races | Signing up | `runner` |
| **Race admin** | Edit the catalog, review suggestions | A super admin ticks a box on the Platform page | `race_admin` |
| **Super admin** | Give roles, switch sign-ups and suggestions on or off | The first one by script at deploy, others by a super admin | `platform_super_admin` |

One person can hold several roles. The PO holds all three. An **organizer** runs the real event and has no account in v1.

## 4. The five statuses

Each answers a different question, so they never share one field.

| Status | Belongs to | The question | Who changes it |
| --- | --- | --- | --- |
| **Listing** | Race and category | Can the public see it? | Race admin |
| **Event** | Race | Is it really happening? | Race admin |
| **Suggestion** | Suggestion | What did we decide? | Race admin |
| **Race status** | Entry | Where am I with this race? | Runner |
| **Season place** | Entry | Is it in my active list? | Runner |

### Listing (`publish_status`)

```mermaid
stateDiagram-v2
  [*] --> Draft: admin adds it
  Draft --> Published: needs at least one link
  Published --> Unpublished: hide it
  Unpublished --> Published: show it again
```

### Event (`event_status`)

Any of the three can change to any other.

| Value | Effect |
| --- | --- |
| Scheduled | Normal |
| Postponed | Date crossed out, still saveable, no reminders |
| Cancelled | Stays visible with a badge, cannot be saved, no reminders |

### Suggestion (`workflow_status`)

```mermaid
stateDiagram-v2
  [*] --> Submitted: runner sends it
  Submitted --> InReview: admin starts review
  Submitted --> Accepted
  Submitted --> Rejected
  InReview --> Accepted: becomes a draft race, or links to an existing one
  InReview --> Rejected: with a reason
```

### Race status (`runner_status`)

The runner may pick any value at any time. The usual path:

```mermaid
stateDiagram-v2
  [*] --> Planned: saved
  Planned --> Registered: paid the organizer
  Registered --> Completed
  Registered --> DidNotFinish
  Planned --> Skipped
  Registered --> Skipped
```

### Season place (`hub_visibility`)

```mermaid
stateDiagram-v2
  [*] --> Active: saved
  Active --> Archived: put away, no alerts
  Archived --> Active: restore
  Archived --> [*]: delete
```

## 5. Main flows

### From suggestion to race day

```mermaid
flowchart LR
  S[Runner suggests a race] --> R[Admin reviews]
  R -->|accept| D[Draft race]
  A[Admin adds a race] --> D
  D -->|publish| C[Catalog]
  C -->|runner saves a category| E[Season]
  E --> N[Alerts when it changes]
  E --> M[Reminders at 30, 14, 7, 3 days]
  E --> K[Calendar feed]
```

### How one change reaches a runner

```mermaid
sequenceDiagram
  actor Admin as Race admin
  participant Server
  participant DB as Database
  participant Notif as Notifications app
  actor Runner
  Admin->>Server: move the date
  Server->>DB: save the change and the event together
  Server->>Notif: deliver the event, retry until it lands
  Notif->>DB: one inbox message per runner
  Runner->>Notif: open the inbox
```

## 6. Tech words

```mermaid
flowchart TB
  B[Browser] --> W[web: pages and the only public address]
  W --> S[server: race, account, ops]
  W --> N[notifications: inbox]
  S -->|events| N
  S --> P[(Postgres)]
  N --> P
```

| Word | Means |
| --- | --- |
| **Domain event** | A note from the server: "this happened, tell these people" |
| **Outbox** | The table where events wait, so none is lost when notifications is down |
| **Scoped** | Sent only to the people it concerns, never to everyone |
| **Contract** | The Zod schema both sides of an API obey, in `packages/validation` |
| **Namespace** | A fenced area of code: `race`, `account`, `ops`. Lint blocks shortcuts between them |
| **Auth email** | Sign-in link, confirmation, password reset. Alerts and reminders are not email in v1 |
| **Seed** | Fictional races and accounts for development |
| **e2e** | A robot clicks through the real app in a real browser |
| **Staging / production** | The rehearsal copy and the real one, both on Coolify |

## 7. Planning words

| Word | Means |
| --- | --- |
| **v1** | The first release. Anything outside the spec's v1 fence waits |
| **CAP-n** | One thing the product can do, with a test for done |
| **AD-n** | One architecture decision |
| **Epic / story** | A group of work / one piece that can be finished and checked |
| **PO** | Product owner: decides what. The **tech lead** decides how |
