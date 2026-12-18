---
title: runify.icu v1 — implementation stack (spec companion)
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

Load-bearing stack choices for implementers. Architecture spine **AD-1–AD-10** and [`../architecture-runify-icu/architecture-runify-icu.md`](../architecture-runify-icu/architecture-runify-icu.md) govern structure; scaffold commands remain in [`../archive/pre-bmad/stack-proposal.md`](../archive/pre-bmad/stack-proposal.md) until absorbed by tickets.

## Monorepo

| Item | Choice |
| --- | --- |
| Scaffold | Better-T-Stack **3.44.2** + Turborepo |
| Package manager | **Bun** repo-wide |
| Layout | Every app/package uses **`src/`** |

**Scaffold flags (required):** `--api none`, `--frontend next`, `--backend elysia`, `--runtime bun`, `--database postgres`, `--orm drizzle`, `--auth better-auth`, `--addons turborepo`, `--payments none`.

**Post-scaffold MUST:** remove/stop using `apps/web/src/app/`; use **`apps/web/src/pages/`** only.

## Apps

| App | Runtime (prod) | Role |
| --- | --- | --- |
| `apps/web` | **Node** `next build` / `next start` | Pages Router UI, Eden + inbox client |
| `apps/server` | **Bun** Elysia | Domain API (`race`, `account`, `ops`) |
| `apps/notifications` | **Bun** Elysia | Notification ingest, inbox, delivery |

## API and types

- **Elysia** single exported `App` type; web uses **`@elysiajs/eden`** Treaty only — **MUST NOT** add `@trpc/*`.
- **`packages/validation`**: **Zod only** for shared request/response shapes.
- Errors: one validated API error shape in validation package.

## Data and auth

- **Drizzle** + **PostgreSQL** (Coolify).
- **better-auth**: email/password + magic link.
- Public ids: **UUID v7** (time-ordered, Postgres `uuid` type, Drizzle-friendly). Generate in app via a v7-capable library at insert time.

## UI and styling

- **Mantine v7** for application UI.
- **Tailwind** scoped **only** to deferred paths such as `features/share-cards/**` — not v1 product surface.

## Cross-cutting libraries

- **dayjs** for app-layer dates; **`timestamptz`** in DB.
- **pino** on server and notification apps — no raw `console.log` on prod paths.

## Tooling and CI

- **Biome**: primary format + TS/JS lint.
- **dependency-cruiser**: namespace rules from [`../architecture-runify-icu/namespaces.md`](../architecture-runify-icu/namespaces.md).
- **`turbo run lint`**: **MUST** run Biome + depcruise once apps exist; CI job name **`ci`**.
- **MUST NOT** maintain two full lint stacks; narrow ESLint only if a dependency requires it (**AD-10**).

## Infra (v1)

- Deploy: **Coolify** Docker — web (Node), api + notifications (Bun), Postgres.
- Public DNS: **Cloudflare** proxied.
- Blobs: **Cloudflare R2** when needed (share-cards later).

## Module map (summary)

See architecture **Structural Seed** and namespaces companion — `race/{catalog,schedule,suggestions}`, `account/{auth,rbac}`, `ops/platform`, `features/inbox` → notifications app.
