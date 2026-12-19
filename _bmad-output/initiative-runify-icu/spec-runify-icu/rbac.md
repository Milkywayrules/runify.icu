---
title: runify.icu v1 — RBAC matrix
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

Every new account gets `runner`. Other roles are granted in ops or by bootstrap.

Role keys (stored and checked in code): **`runner`**, **`race_admin`**, **`platform_super_admin`**. One user **MAY** hold multiple roles. Permissions below are **additive** — a user with `race_admin` and `runner` gets both sets.

## Session vs anonymous

| Action | Anonymous | Authenticated (any role) |
| --- | --- | --- |
| Read **published** catalog (list/detail) | **Allow** | **Allow** |
| Save to private schedule | **Deny** | **Allow** if `runner` (or role that includes runner capabilities) |
| Suggest a race | **Deny** | **Allow** if `runner` |
| Read own schedule / inbox | **Deny** | **Allow** (own data only) |

## Runner (`runner`)

| Resource | Read | Create | Update | Delete / archive |
| --- | --- | --- | --- | --- |
| Own schedule entries | Own | Own (published, not cancelled row) | Own (`runner_status`, `priority`, `notes`, `hub_visibility`, `finish_seconds`) | Own, archived only |
| Own calendar feed URL | Own | **Yes** | Regenerate | Revoke |
| Own suggestions | Own | **Yes** | **No** after submit (admin workflow) | **No** in v1 unless spec later adds withdraw |
| Catalog (published) | **Yes** | **No** | **No** | **No** |
| Own files and memories of own entries | Own | Own | Keep or replace | Own |
| Mistake reports | — | **Yes** | **No** | **No** |
| Inbox (notification app) | Own | — | Read state own | — |

## Race admin (`race_admin`)

| Resource | Read | Create | Update | Delete |
| --- | --- | --- | --- | --- |
| Catalog editions & category rows | All (incl. draft) | **Yes** | **Yes** (`publish_status`, fields) | Per soft-delete rules |
| Race photos, notices, "still correct" | All | **Yes** | — | **Yes** |
| Mistake reports | All | **No** (runners create) | Close | **No** |
| Catalog import | — | **Yes**, as drafts | — | — |
| Audit trail | **No** screen yet | Written by the server | **Never** | **Never** |
| Suggestions queue | All | **No** (runners create) | **Yes** (review, `workflow_status`, publish) | Per policy |
| Runner schedules, files, memories | **Deny** | **Deny** | **Deny** | **Deny** |
| Ops / platform user admin | **Deny** | **Deny** | **Deny** | **Deny** |

Race admin work **MUST** live under server/web **`race/*`** namespaces (**AD-9**).

## Platform super-admin (`platform_super_admin`)

| Resource | Read | Create | Update | Delete |
| --- | --- | --- | --- | --- |
| Users & role assignment | **Yes** | Invite/create user as product allows | **Yes** (roles) | Per policy |
| Platform / system config | **Yes** | **Yes** | **Yes** | Per policy |
| Catalog editorial | **No** default path | **No** | **No** | **No** |

Super-admin work **MUST** live under **`ops/*`** (**AD-9**). **MUST NOT** conflate `race_admin` catalog tools with ops platform tools.

## Enforcement

- **MUST** centralize role checks in `account/rbac` (or better-auth plugin + shared guards) and apply on every mutating Elysia route.
- **MUST** refuse removing the last `platform_super_admin`.
- **MUST NOT** rely on UI-only hiding for authorization.
- Public catalog routes **MUST NOT** require session (**AD-6**).
