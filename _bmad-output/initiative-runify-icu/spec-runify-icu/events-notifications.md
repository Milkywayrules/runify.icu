---
title: runify.icu v1 — domain events and notification contract
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

## Boundary

- **Publisher:** `apps/server`, through `packages/events`. Handlers write an outbox row; they **MUST NOT** write inbox rows, render messages, or send mail.
- **Consumer:** `apps/notifications` — ingest, templates, per-user inbox, read state.
- **Web:** `features/inbox` calls the notification API (**AD-3**), same origin.

Diagrams: [`../brief-runify-icu/diagrams.md`](../brief-runify-icu/diagrams.md).

## Transport

1. The domain change and its `event_outbox` row commit in **one transaction**.
2. A dispatcher in `apps/server` posts pending rows to `POST /internal/events` on `apps/notifications` with a shared bearer secret, retrying with backoff.
3. Ingest is idempotent: unique on (`event_id`, `user_id`).

A notification outage **MUST NOT** fail or slow a catalog edit. The internal route **MUST NOT** be reachable through the public web origin.

## Envelope

| Field | Purpose |
| --- | --- |
| `eventId` | UUID v7, idempotency |
| `type`, `version` | Event name and payload version (`1`) |
| `occurredAt` | ISO timestamp |
| `actorUserId` | Who caused it |
| `affectedUserIds` | The only users who may be notified; never empty |
| `payload` | Per type, below |

## Events

| Type | Emitted when | Payload | Recipients |
| --- | --- | --- | --- |
| `catalog.category_row.updated` | Any persisted field change on a row, publish state included | `categoryRowId`, `editionId`, `editionTitle`, `editionSlug`, `rowName`, `changes[]` | Active savers of the row |
| `catalog.event_edition.updated` | Any persisted field change on an edition, status and publish state included | `editionId`, `editionTitle`, `editionSlug`, `changes[]` | Active savers of any row in it, once each |
| `schedule.registration.alert` | A phase opens tomorrow, opens today, or closes in 3 days | `editionId`, `editionTitle`, `editionSlug`, `phaseName` (empty without phases), `moment` (`opens_tomorrow`, `opens_today`, `closes_soon`), `date` | Active `planned` savers |
| `catalog.notice.posted` | Admin posts a notice | `noticeId`, `editionId`, `editionTitle`, `editionSlug`, `text` | Active savers |
| `schedule.race.after` | Day 1, 7 and the deletion on day 30 after a race | `editionTitle`, `entryId`, `step` (`ask`, `remind`, `deleted`), `missing[]`, `fileCount`, `deletesOn` | The owner of the entry |
| `race.report.closed` | Admin closes a report | `reportId`, `editionTitle`, `editionSlug`, `outcome`, `note` | The reporter |
| `race.suggestion.reviewed` | Suggestion accepted or rejected | `suggestionId`, `eventName`, `outcome`, `reviewNote`, `editionSlug` (published only) | The suggesting runner |

`changes[]` is `{field, before, after}` as display-safe strings, so a notice can say what changed. One admin action sends a runner at most one notice: a change derived from another (fees from phases) adds no second one. Banner, map and source link changes are never announced. A no-op save emits nothing.

## Authentication

`apps/notifications` resolves the caller by forwarding the session cookie to `apps/server` (`/api/auth/get-session`). It **MUST NOT** read auth tables.

## Persistence (AD-4)

Tables live in Postgres schema `notify`, owned by `apps/notifications`, with external ids only and no FKs to domain tables.
