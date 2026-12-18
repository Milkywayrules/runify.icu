---
title: runify.icu v1 — glossary
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

| Term | Definition |
| --- | --- |
| **Login auth** | Email/password and magic link via better-auth — the only v1 sign-in methods. |
| **Integration** | Post-login activity OAuth (Strava, Garmin, etc.) — **not v1**. |
| **Event edition** | A real-world race occurrence (e.g. Jakarta Running Festival 2026). |
| **Category row** | Selectable catalog unit (distance/fee/link/metadata) that runners save to schedule. |
| **Catalog masterdata** | Admin-curated editions and category rows; schedule entries reference rows, not free text. |
| **Hub visibility** | Runner schedule dimension: `active`, `archived` — separate from catalog `publish_status`. Delete removes the row. |
| **Leg** | One ordered discipline (swim, bike, run) with a distance inside a multisport category row. |
| **Auth email** | Magic link, verification and password reset mail; required in v1, unrelated to change notices. |
| **Notification module** | `apps/notifications` (+ shared packages); ingest, inbox, delivery — extractable to standalone deploy later. |
| **Scoped domain event** | Event whose fan-out is limited to `affectedUserIds` (savers of a catalog row), not broadcast. |
| **Race namespace** | Server/web `race/*` — catalog, schedule, suggestions; home of **race_admin** editorial work. |
| **Ops namespace** | Server/web `ops/*` — **platform_super_admin** user/role/config; not catalog CRUD. |
