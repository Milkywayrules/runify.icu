---
title: runify.icu v1 — audit fields and multi-status
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

## Audit columns (all persistent domain tables)

Every table in `packages/db` domain schemas **MUST** include:

| Column | Type (conceptual) | Rule |
| --- | --- | --- |
| `created_at` | `timestamptz` | Set on insert |
| `updated_at` | `timestamptz` | Set on every update |
| `created_by` | actor id (user UUID) | Set on insert |
| `updated_by` | actor id (user UUID) | Set on every update |

When a row uses soft-delete:

| Column | Rule |
| --- | --- |
| `deleted_at` | Set when soft-deleted |
| `deleted_by` | Actor who soft-deleted |

**MUST NOT** omit audit columns on new entities. Tables owned by better-auth (`session`, `account`, `verification`) keep the library's shape; append-only tables (`event_outbox`) carry `created_at` only. Notification-app-owned tables follow the same convention inside the notification schema namespace.

System or migration actors **MAY** use a documented sentinel id for bootstrap rows (see [`ops-bootstrap.md`](ops-bootstrap.md)).

## Audit trail (CAP-14)

`audit_trail`, append-only, owned by the history module: `id`, `at`, `actor_id`, `source` (`app`, `import`, `system`), `action` (`created`, `updated`, `published`, `unpublished`, `deleted`, `reviewed`), `entity_type` (`event_edition`, `category_row`, `race_photo`, `race_notice`, `race_report`, `race_suggestion`, `user_role`, `platform_setting`), `entity_id`, `parent_id` (the race a category belongs to), `changes` as `{field: {before, after}}` with the stored values. A trigger refuses update and delete. Audit columns stay out of `changes`. Runner data (entries, notes, times) is never recorded here.

## Orthogonal status dimensions (v1)

**MUST NOT** collapse these into one `status` column.

### `publish_status` — catalog edition and category row

| Value | Meaning |
| --- | --- |
| `draft` | Not visible on public catalog |
| `published` | Visible on public catalog (CAP-1) |
| `unpublished` | Was published; hidden from public catalog without deleting masterdata |

Applies to: **event edition**, **category row** (both carry the dimension where product requires independent publish — if edition-level publish gates all rows, document in implementation but **MUST NOT** merge with workflow or hub enums).

Public visibility needs **both** the edition and the row `published`. Unpublishing never removes a runner's saved entry: the owner still sees live data plus a "no longer listed" badge.

### `event_status` — event edition

| Value | Meaning |
| --- | --- |
| `scheduled` | Going ahead as listed (default) |
| `postponed` | Date no longer valid; new date may follow |
| `cancelled` | Will not happen; stays visible, badged, and cannot be newly saved |

### `workflow_status` — race suggestion

| Value | Meaning |
| --- | --- |
| `submitted` | Runner filed; awaiting admin |
| `in_review` | Admin actively verifying |
| `accepted` | Approved; linked to the catalog edition it became (draft or existing) |
| `rejected` | Declined; not added to catalog |

Transitions are admin-driven after `submitted` except runner create → `submitted`.

### `hub_visibility` — runner schedule entry

| Value | Meaning | Allowed transitions |
| --- | --- | --- |
| `active` | On default My races hub | → `archived` |
| `archived` | Off default hub; restorable | → `active`, or physical delete |

Delete is a **physical row delete**, not a stored value, and **MUST** be refused unless the entry is `archived`. A runner has at most one entry per category row.

### Not v1

- `payment_status` — no checkout on runify in v1.

## Runner-owned fields on schedule entries

Separate from catalog masterdata and from `hub_visibility`:

- **`runner_status`** — `planned` (default), `registered`, `completed`, `dnf`, `skipped`.
- **`priority`** — optional `A`, `B`, `C` (goal race, important, training race).
- **`notes`** — free text for the runner only.
- **`finish_seconds`** — optional, 1 second to 7 days, only from race day on. Setting it sets `runner_status` to `completed`; choosing another status clears it.

Catalog field changes **do not** copy into notes; hub displays **live join** to catalog columns.

## Catalog model (reference)

- **Event edition** — real-world occurrence (e.g. Jakarta Running Festival 2026).
- **Category row** — unit saved to schedule (e.g. half marathon): distance label, fees, description, outbound registration link, edition metadata.

Runners schedule **category rows**, not whole editions only when multiple distances exist.
