---
name: runify.icu
type: architecture-spine
purpose: build-substrate
altitude: initiative
paradigm: modular monolith (extractable services)
scope: runify.icu v1 monorepo — catalog, schedule, auth, notifications
status: final
created: "2026-10-03"
updated: "2026-12-18"
binds:
  - brief-runify-icu
sources:
  - brief-runify-icu/brief-runify-icu.md
  - brief-runify-icu/addendum.md
companions:
  - architecture-runify-icu/namespaces.md
---

# Architecture Spine — runify.icu

## Design Paradigm

**Modular monolith** in one Turborepo: multiple deployable apps and shared packages with **hard module boundaries** and **public module APIs**. Domain logic lives in `apps/server` modules; notification delivery is a **separate app** in-repo, extractable to its own repo/deploy later without changing event contracts.

```mermaid
flowchart TB
  WEB["apps/web\nNext Pages Router"]
  API["apps/server\nElysia domain API"]
  NOTIF["apps/notifications\nElysia notification service"]
  PKG["packages/*\nvalidation, db, events"]

  WEB -->|"Eden Treaty"| API
  WEB -->|"inbox API"| NOTIF
  API --> PKG
  NOTIF --> PKG
  API -->|"domain events"| NOTIF
```

## Invariants & Rules

### AD-1 — Pages Router web, Elysia API, Eden Treaty client [ADOPTED]

- **Binds:** `apps/web`, `apps/server`, all API consumers
- **Prevents:** App Router default, tRPC, untyped fetch against internal API
- **Rule:** Routes under `apps/web/src/pages/` only. Each Elysia service exports one `App` type; web uses one `@elysiajs/eden` Treaty client per service. **MUST NOT** add `@trpc/*`. Shared request/response shapes in `packages/validation` (Zod only).

### AD-2 — Feature module boundaries (server + web)

- **Binds:** `apps/server/src/modules/*`, `apps/web/src/features/*`
- **Prevents:** Cross-feature deep imports, duplicated validation
- **Rule:** **MUST NOT** import another feature’s or namespace’s internals. Shared schemas in `packages/validation`; cross-module calls via explicit public entrypoints only. Namespace layout and import matrix: [`namespaces.md`](./namespaces.md).

### AD-3 — Notification module isolation

- **Binds:** `apps/notifications`, catalog/schedule modules in `apps/server`
- **Prevents:** Inbox/templates/delivery embedded in catalog CRUD; silent coupling that blocks extraction
- **Rule:** Catalog/schedule **MUST** emit **scoped domain events** (e.g. catalog row changed → affected user ids) via the outbox in `packages/events` (AD-11); **MUST NOT** send notifications inline beyond a thin publisher adapter. `apps/notifications` owns ingest, templates, per-user inbox, read state, and channel dispatch. Web inbox UI **MAY** call notification HTTP/API directly.

### AD-4 — Data ownership

- **Binds:** `packages/db`, each module
- **Prevents:** Notification tables in domain migrations without boundary; shared DB anti-pattern without rules
- **Rule:** **Primary Postgres** for runify domain (catalog, schedule, auth, RBAC). Notification persistence **MAY** share the same Postgres instance in v1 but **MUST** use a **separate schema or table namespace** owned only by `apps/notifications`. No cross-schema FKs from notification rows to domain rows except stable external ids (user id, catalog row id).

### AD-5 — Audit and multi-status columns

- **Binds:** all domain entities in `packages/db` (better-auth core tables keep the library's shape)
- **Prevents:** Inconsistent timestamps/actors; overloaded single `status` enum
- **Rule:** Every table **MUST** include `created_at`, `updated_at`, `created_by`, `updated_by`. Soft-delete **MUST** use `deleted_at` / `deleted_by` when applicable. Use **orthogonal status columns** per concern (`publish_status`, `workflow_status`, `hub_visibility`, …) — names fixed in spec kernel.

### AD-6 — Auth and RBAC

- **Binds:** `modules/auth`, all protected routes
- **Prevents:** Ad-hoc role checks; Strava/Garmin as login
- **Rule:** **better-auth** for email/password (verified email required) + magic link, mailed through `packages/mailer`. Roles: **runner**, **race_admin**, **platform_super_admin** (exact keys in spec). Public catalog read **MUST NOT** require session; mutating schedule/admin **MUST**.

### AD-7 — Runtime and deploy targets [ADOPTED]

- **Binds:** CI, Docker, Coolify
- **Prevents:** Bun-only Next prod; wrong process manager assumptions
- **Rule:** `apps/server` and `apps/notifications`: **Bun** in prod. `apps/web`: **Node** `next build` + `next start`. Postgres on Coolify; public DNS Cloudflare proxied; blobs R2 when needed (share-cards later).

### AD-8 — v1 product scope fence

- **Binds:** all new modules
- **Prevents:** Scope creep into integrations, profile, groups, share cards
- **Rule:** **MUST NOT** add Strava/Garmin/Coros sync, public profile URLs, groups, or share-card pipelines in v1 scaffolding. Integrations module folder **MAY** exist as empty/deferred stub only if spec explicitly schedules it later.

### AD-9 — Domain namespaces (race / account / ops) [ADOPTED]

- **Binds:** `apps/server/src/modules/*`, `apps/web/src/features/*`
- **Prevents:** Flat module sprawl; race_admin conflated with platform super-admin paths
- **Rule:** **MUST** use namespace roots **`race`**, **`account`**, **`ops`** with submodules as in [`namespaces.md`](./namespaces.md). **race_admin** work **MUST** live under `race/*`; **platform_super_admin** under `ops/*`. **`apps/notifications`** remains a separate app, not a fourth server namespace.

### AD-10 — Biome + dependency-cruiser boundaries [ADOPTED]

- **Binds:** repo root tooling, Turborepo `lint` task, CI `ci`
- **Prevents:** Architecture rules existing only in docs; Biome vs ESLint duplicate lint
- **Rule:** **Biome** **MUST** be the primary formatter and TS/JS linter. **dependency-cruiser** **MUST** enforce namespace import rules from `namespaces.md`. Turborepo **MUST** orchestrate both; Turborepo alone **MUST NOT** be treated as boundary enforcement. After BTS scaffold, reconcile away redundant ESLint overlap (keep ESLint only if required by a dependency; no second full lint stack).

### AD-11 — Transactional outbox for domain events [ADOPTED]

- **Binds:** `apps/server`, `packages/events`, `apps/notifications`
- **Prevents:** Lost or phantom notices when a process dies between the DB write and the HTTP call; catalog edits failing because notifications are down
- **Rule:** The domain change and its `event_outbox` row **MUST** commit together. A dispatcher posts pending rows with a bearer secret and retries. Consumers **MUST** be idempotent on `eventId` + user.

### AD-12 — One public origin, session introspection [ADOPTED]

- **Binds:** `apps/web`, `apps/server`, `apps/notifications`
- **Prevents:** Cross-site cookies and CORS; notifications reading auth tables
- **Rule:** The browser talks only to the web origin; Next rewrites `/api/*` to the server and `/notify/*` to notifications, and **MUST NOT** expose `/internal/*`. Notifications resolves sessions by forwarding the cookie to the server.

### AD-13 — One history module [ADOPTED]

- **Binds:** `apps/server/src/modules/history`, every module that changes shared data
- **Prevents:** Audit writes scattered over handlers; history that can be edited; a dependency from `race` to `ops`
- **Rule:** `history` is a leaf: every namespace **MAY** call its `index.ts`, it calls none. Its table is exported only from `@runify/db/history`, which only this module **MAY** import (checked by dependency-cruiser). Callers pass the transaction that made the change. A later activity log joins this module with its own table and a 12-month limit.

### AD-14 — Scheduled work lives with its feature [ADOPTED]

- **Binds:** reminders, registration alerts
- **Rule:** A pass is a plain function that takes the database and the time, sends each message once through a unique key, and is started by one shared timer.

### AD-15 — Outside services sit behind a package [ADOPTED]

- **Binds:** `packages/mailer`, `packages/storage`, any later outside service
- **Prevents:** Vendor calls in features; a missing account blocking development or tests
- **Rule:** A package offers a small interface, a local version for development and tests, and the real one. `apps/server/src/lib/runtime.ts` picks from the environment; features receive it through `Deps`. `packages/storage`: `put`, `get`, `delete`. A key waits in `storage_cleanup` before its upload and after its removal; a timed pass deletes what is due, so no file is ever left behind unknown.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | kebab-case routes; snake_case DB columns; PascalCase Zod schema exports |
| IDs | UUID v7 in Postgres `uuid`; never int serials for public ids |
| Dates | `timestamptz` in DB; **dayjs** in app code |
| Errors | Zod-validated API errors; shape defined once in `packages/validation` |
| Logging | **pino** on server/notification apps; no raw `console.log` in prod paths |
| Events | Past tense names `catalog.category_row.updated`; envelope includes `affectedUserIds[]` for fan-out |
| Lint / format | **Biome** (primary); **dependency-cruiser** (namespace boundaries); `turbo run lint` runs both post-scaffold |

## Stack

Owned by [`../spec-runify-icu/stack.md`](../spec-runify-icu/stack.md). Not repeated here.

## Structural Seed

```text
apps/
  web/src/
    pages/
    features/
      race/
        catalog/
        schedule/
        suggestions/
      account/
      ops/
      inbox/               # calls apps/notifications
  server/src/
    modules/
      race/
        catalog/
        schedule/
        suggestions/
        api.ts             # mount /race/*
      account/
        auth/
        rbac/
        api.ts
      ops/
        platform/
        api.ts
  notifications/src/
packages/
  config/                  # shared tsconfig
  db/src/                  # domain + auth schema, migrations
  validation/src/          # Zod contracts
  events/src/              # event contracts, outbox
  mailer/src/              # SMTP auth email
  storage/src/             # files: disk or S3-compatible bucket
```

`apps/notifications` owns its own `notify` schema and migrations inside the app.

```mermaid
flowchart LR
  subgraph deploy["Coolify v1"]
    W["web container\nNode Next"]
    S["api container\nBun Elysia"]
    N["notifications container\nBun Elysia"]
    P["PostgreSQL"]
  end
  W --> S
  W --> N
  S --> P
  N --> P
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Public catalog browse | `race/catalog`, `features/race/catalog` | AD-2, AD-6, AD-8, AD-9 |
| Private schedule + hub visibility | `race/schedule`, `features/race/schedule` | AD-2, AD-5, AD-8, AD-9 |
| Suggest → review → publish | `race/suggestions`, `features/race/suggestions` | AD-2, AD-5, AD-9 |
| Login + RBAC | `account/auth`, `account/rbac`, `features/account` | AD-6, AD-9 |
| Platform super-admin | `ops/platform`, `features/ops` | AD-6, AD-9 |
| Catalog change notifications | `race/catalog` (emit), `apps/notifications`, `features/inbox` | AD-3, AD-4, AD-10 |
| Repo lint / boundaries | Biome + dependency-cruiser via Turborepo | AD-10 |

## Deferred

- Strava/Garmin integrations (AD-8).
- Share cards, and Tailwind with them.
- Public profile, groups, social graph.
- Promoting `apps/notifications` to its own repo (AD-3, AD-4, AD-11, AD-12 keep it possible).
- Email as a channel for change notices.
