---
title: runify.icu — domain namespaces (A + lint)
type: architecture-companion
companion: architecture-runify-icu.md
status: final
updated: "2026-10-03"
---

Logical **namespaces** for the modular monorepo. Physical folders match namespace roots. Import rules are **enforced** by **dependency-cruiser** (see AD-10); format and day-to-day lint use **Biome**.

## Namespace map

| Namespace | Server path | Web path | Roles / purpose |
| --- | --- | --- | --- |
| **race** | `modules/race/{catalog,schedule,suggestions}` | `features/race/{catalog,schedule,suggestions}` | Runner wedge + **race_admin** editorial (catalog CRUD, suggestion review/publish) |
| **account** | `modules/account/{auth,rbac}` | `features/account/` | Login (better-auth), role checks |
| **ops** | `modules/ops/platform/` | `features/ops/` | **platform_super_admin** — users, roles, system config; **MUST NOT** own catalog editorial |
| **history** | `modules/history/` | none yet | Audit trail. A leaf: callable by all, calls none (AD-13) |
| **guide** | none | `features/guide/` | Start list, tour and guide page from one list of topics; **MUST NOT** import race features |
| **notify** | `apps/notifications/` | `features/inbox/` | Inbox UI + delivery app (AD-3); not under `race/` |

Each submodule **MUST** expose a public entry (`index.ts` or `api.ts`). AD-2 applies **inside** `race/` (no deep imports between catalog / schedule / suggestions).

## Allowed dependency edges (summary)

```mermaid
flowchart LR
  race["race/*"]
  account["account/*"]
  ops["ops/*"]
  pkg["packages/*"]
  notif["apps/notifications"]

  race --> account
  race --> pkg
  ops --> account
  ops --> pkg
  account --> pkg
  race -->|"events only"| notif
  notif --> pkg
```

| From | May import | Must not import |
| --- | --- | --- |
| `race/*` | `account` public API, `packages/*`, publish via `packages/events` | `ops/*` internals, `apps/notifications` internals |
| `account/*` | `packages/*` | `race/*`, `ops/*` internals |
| `ops/*` | `account` public API, `packages/*` | `race/*` internals |
| `apps/notifications` | `packages/*` | `race/*`, `ops/*` module internals |
| `apps/web/features/*` | Eden client, notification inbox API, shared UI packages | server module internals |

## Tooling (pattern 1 — locked)

| Tool | Role |
| --- | --- |
| **Biome** | Format + primary TS/JS lint (`biome check` / `biome format`) |
| **dependency-cruiser** | Namespace / layer rules (`depcruise --validate`); config at repo root after scaffold |
| **Turborepo** | Orchestrates `lint` = Biome + depcruise (+ typecheck); **does not** replace boundary rules |

## CI / local

- `turbo run lint` **MUST** include Biome and dependency-cruiser once apps exist.
- Lefthook **MAY** run Biome on staged TS; full depcruise on pre-push or CI only (speed).

Rules live in `.dependency-cruiser.cjs` at the repo root.
