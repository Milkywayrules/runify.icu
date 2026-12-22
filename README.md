# runify.icu

A race planner for people who enter a lot of races. Find races in a curated catalog (running, trail, triathlon, duathlon), save the distance you entered, and see live details, registration deadlines and changes in one private place. After the race, keep your time, medal and photos with it.

There is no Strava/Garmin sync, public profile, group, share card or checkout. See the [spec](./_bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md).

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

Without `SMTP_URL`, auth emails are written to `.data/mail/` as JSON; open the newest file for the link. Uploaded files go to `.data/storage/`.

## Checks

| Command | What it does |
| --- | --- |
| `bun run lint` | Biome and namespace boundaries |
| `bun run check-types` | TypeScript in every workspace |
| `bun run test` | All tests, spread over a few throwaway databases |
| `bun run test:e2e` | Browser walk through the main path |
| `bun run build` | Production build of the web app |

## Layout

| Path | What lives there |
| --- | --- |
| `apps/web` | Next.js Pages Router, Mantine. The only public origin |
| `apps/server` | Elysia API: `race`, `account`, `ops` |
| `apps/notifications` | Elysia inbox service with its own `notify` schema |
| `packages/validation` | Zod contracts shared by all three |
| `packages/db`, `events`, `mailer`, `storage` | Schema and migrations, event outbox, auth email, uploaded files |
| `_bmad-output/initiative-runify-icu` | Spec, architecture, tickets |

Agents and contributors: start with [AGENTS.md](./AGENTS.md). Deploy: [docs/deploy.md](./docs/deploy.md).
