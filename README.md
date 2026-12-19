# runify.icu

A season planner for people who enter a lot of races. Find races in a curated catalog (running, trail, triathlon, duathlon), save the exact category you entered, and see live details, date clashes, registration deadlines and changes in one private hub.

v1 has no Strava/Garmin sync, public profiles, groups, share cards or checkout. See the [spec](./_bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md).

New here? Read the [shared language](./_bmad-output/initiative-runify-icu/spec-runify-icu/glossary.md): every term, status and flow, with diagrams.

## Run it locally

Needs [Bun](https://bun.sh) 1.3+ and Docker.

```bash
bun install
cp .env.example .env
bun run db:up          # Postgres on 127.0.0.1:54329
bun run db:migrate
bun run db:seed:dev    # sample races and three accounts
bun run dev            # http://localhost:3100
```

Without `SMTP_URL`, auth emails are written to `.data/mail/` as JSON; open the newest file for the link.

## Checks

| Command | What it does |
| --- | --- |
| `bun run lint` | Biome and namespace boundaries |
| `bun run check-types` | TypeScript in every workspace |
| `bun run test` | API tests on a throwaway database |
| `bun run test:e2e` | Browser walk through the main path |
| `bun run build` | Production build of the web app |

## Layout

| Path | What lives there |
| --- | --- |
| `apps/web` | Next.js Pages Router, Mantine. The only public origin |
| `apps/server` | Elysia API: `race`, `account`, `ops` |
| `apps/notifications` | Elysia inbox service with its own `notify` schema |
| `packages/validation` | Zod contracts shared by all three |
| `packages/db`, `events`, `mailer` | Schema and migrations, event outbox, auth email |
| `_bmad-output/initiative-runify-icu` | Spec, architecture, tickets |

Agents and contributors: start with [AGENTS.md](./AGENTS.md). Deploy: [docs/deploy.md](./docs/deploy.md).
