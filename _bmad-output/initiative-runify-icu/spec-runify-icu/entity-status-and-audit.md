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

**MUST NOT** omit audit columns on new entities. Notification-app-owned tables follow the same convention inside the notification schema namespace.

System or migration actors **MAY** use a documented sentinel id for bootstrap rows (see [`ops-bootstrap.md`](ops-bootstrap.md)).

## Orthogonal status dimensions (v1)

**MUST NOT** collapse these into one `status` column.

### `publish_status` — catalog edition and category row

| Value | Meaning |
| --- | --- |
| `draft` | Not visible on public catalog |
| `published` | Visible on public catalog (CAP-1) |
| `unpublished` | Was published; hidden from public catalog without deleting masterdata |

Applies to: **event edition**, **category row** (both carry the dimension where product requires independent publish — if edition-level publish gates all rows, document in implementation but **MUST NOT** merge with workflow or hub enums).

### `workflow_status` — race suggestion

| Value | Meaning |
| --- | --- |
| `submitted` | Runner filed; awaiting admin |
| `in_review` | Admin actively verifying |
| `accepted` | Approved; catalog publish path executed or scheduled |
| `rejected` | Declined; not added to catalog |

Transitions are admin-driven after `submitted` except runner create → `submitted`.

### `hub_visibility` — runner schedule entry

| Value | Meaning | Allowed transitions |
| --- | --- | --- |
| `active` | On default My races hub | → `archived` |
| `archived` | Off default hub; restorable | → `active`, → `deleted` |
| `deleted` | Hard removed from hub | Terminal |

**MUST NOT** transition `active` → `deleted` directly. Hard delete **only** from `archived`.

### Not v1

- `payment_status` — no checkout on runify in v1.

## Runner-owned fields on schedule entries

Separate from catalog masterdata and from `hub_visibility`:

- **`runner_status`** — personal planning label (values **TBD** in UX; store as controlled enum or short string per UX spec).
- **`notes`** — free text for the runner only.

Catalog field changes **do not** copy into notes; hub displays **live join** to catalog columns.

## Catalog model (reference)

- **Event edition** — real-world occurrence (e.g. Jakarta Running Festival 2026).
- **Category row** — unit saved to schedule (e.g. half marathon): distance label, fees, description, outbound registration link, edition metadata.

Runners schedule **category rows**, not whole editions only when multiple distances exist.
