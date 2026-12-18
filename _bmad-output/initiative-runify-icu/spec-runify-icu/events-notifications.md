---
title: runify.icu v1 — domain events and notification contract
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

## Boundary (recap)

- **Publisher:** `race/catalog` (and only catalog-owned mutations that affect saved rows) via thin adapter in domain API — **MUST NOT** send mail or write inbox rows inline in CRUD handlers beyond publishing.
- **Consumer:** `apps/notifications` — ingest, template selection, per-user inbox, read state, future channels.
- **Web:** `features/inbox` calls notification HTTP/API directly (**AD-3**).

Diagrams: [`../brief-runify-icu/diagrams.md`](../brief-runify-icu/diagrams.md).

## Event transport (v1)

- Shared types and names live in **`packages/events`** (or equivalent).
- Naming: **past tense**, dot-separated, e.g. `catalog.category_row.updated`.
- Delivery mechanism in v1 **MAY** be in-process HTTP, queue, or outbox — **MUST** preserve contract so `apps/notifications` can move to another deploy without changing event shape.

## Minimum payload — `catalog.category_row.updated`

| Field | Required | Purpose |
| --- | --- | --- |
| `eventId` | **Yes** | Idempotency (UUID v7) |
| `occurredAt` | **Yes** | `timestamptz` |
| `catalogCategoryRowId` | **Yes** | Stable row id |
| `catalogEditionId` | **Yes** | Context for templates |
| `changedFields` | **Yes** | Array of field keys changed on the row |
| `affectedUserIds` | **Yes** | Runners with schedule ref to this row; **only** these users receive notice |
| `actorUserId` | **Yes** | Admin or system actor |

**MUST NOT** emit events without resolving `affectedUserIds` from schedule ownership. **MUST NOT** broadcast to all users.

## Notification trigger (v1 — simple)

**Any** persisted change to a **category row** that has **≥1** active schedule reference **MUST** emit `catalog.category_row.updated` with all changed field keys in `changedFields` and notify **every** user in `affectedUserIds`. **MUST NOT** filter to “important fields only” in v1.

## Fan-out rules

- On publish, notification module creates **one inbox item per** `affectedUserIds[]` entry (unless deduped by product rule later).
- Schedule UI **MUST** reflect catalog changes via **live join** regardless of notification delivery timing.

## Channels (v1)

| Channel | v1 |
| --- | --- |
| In-app inbox | **Required** (CAP-7) |
| Email | **Optional** later; same event contract |

## Persistence (AD-4)

Notification tables **MUST** live in a schema/namespace owned by `apps/notifications`. Reference domain rows by **external ids only** — no FK from notification schema to `race` tables.

## Promotion path

Event JSON and inbox HTTP API **MUST** remain stable so the notification app **MAY** move to another repo and Coolify service; runify domain keeps publishing the same event type and payload version.
