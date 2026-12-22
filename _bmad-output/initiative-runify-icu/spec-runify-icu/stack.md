---
title: runify.icu v1 — implementation stack (spec companion)
type: spec-companion
spec: spec-runify-icu.md
status: derived
---

Versions checked 2026-12-18; `package.json` and `bun.lock` are the truth afterwards. Structure is governed by the architecture spine (AD-1–AD-12).

| Area | Choice |
| --- | --- |
| Monorepo | Turborepo, **Bun** repo-wide, every app and package uses `src/` |
| Web | **Next.js 16 Pages Router** (`apps/web/src/pages/`), React 19; prod runs on **Node** |
| API | **Elysia** on Bun, one exported `App` type per service, **Eden Treaty** clients |
| Validation | **Zod 4 only**, shared in `packages/validation`; types from `z.infer`, `interface` only where Zod does not fit |
| Data | **PostgreSQL 16+**, **drizzle-orm 0.45** (stable line, not the 1.0 release candidate) |
| Auth | **better-auth**: email/password with verification, magic link |
| Auth email | SMTP through `packages/mailer`; without `SMTP_URL` in development, mail is written to `.data/mail/` |
| Public ids | **UUID v7** in Postgres `uuid` |
| UI | **Mantine 9**, TanStack Query for server state |
| Files | `packages/storage`: disk by default, any S3-compatible bucket (Cloudflare R2) through Bun's S3 client when configured |
| Fonts, flags | Figtree and Outfit from Fontsource, served by us; `country-flag-icons` as SVG |
| Dates, logs | **dayjs**, **pino** |
| Lint | **Biome** (format + lint), **dependency-cruiser** (boundaries), both under `turbo run lint` |
| Deploy | Coolify Docker: web (Node), server and notifications (Bun), Postgres; Cloudflare proxied DNS; R2 when blobs arrive |

**MUST NOT** add tRPC, App Router, Prisma, another validator, ESLint, or a second CSS framework. Tailwind enters only with share cards (post-v1).

## Scaffold lineage

Better-T-Stack 3.49.7 supplied the workspace skeleton. Dropped on purpose: App Router pages, its shadcn/Tailwind `packages/ui`, the varlock env layer, and drizzle 1.0-rc.
