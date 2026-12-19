---
title: runify.icu v1 — platform super-admin bootstrap
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

## What this is / is not

- **Is:** how the **first** (or next) **`platform_super_admin`** account exists.
- **Is not:** seeding **catalog** races. Catalog content **MUST** enter via **race_admin** in-app (CAP-5).

## Industry-standard pattern (v1)

Use a **one-time, env-driven bootstrap** — common on self-hosted / Coolify / Doppler setups:

1. Deploy secrets define e.g. `BOOTSTRAP_SUPER_ADMIN_EMAIL` (and optionally name).
2. On API startup or a **dedicated idempotent CLI** (`bun run ops:bootstrap-admin`): if **no** user with `platform_super_admin` exists, create (or promote) that email, mark it verified, and assign all three roles; sign in by magic link. If an **unverified** account already holds that email, its passwords and sessions **MUST** be dropped first, so nobody can squat the address. **That first bootstrapped user is the platform super-admin.**
3. If a super-admin **already** exists, bootstrap **no-ops** (safe to run every deploy).
4. Secrets **MUST NOT** live in git; credentials **MUST NOT** be committed.

Alternatives used in industry (pick one in implementation; all acceptable):

| Pattern | When |
| --- | --- |
| **Env bootstrap script** (above) | Small team, single VPS/Coolify — **default for runify v1** |
| **Manual invite** | Second admin: existing super-admin invites via ops UI |
| **Break-glass SQL once** | Emergency only; not documented as normal path |

**MUST NOT** rely on loading catalog JSON via migrations as the editorial workflow.

## better-auth alignment

Use better-auth’s user table + app **`account/rbac`** role assignment. Bootstrap runs **outside** normal runner signup and **MUST** be auditable (`created_by` system/sentinel id documented in code).
