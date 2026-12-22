# runify.icu — agent harness

it is better to over-commit rather than changing things and lost track of it (like from session-to-session of ai agents works).

## BMad-first (mandatory unless user opts out)

Product/planning/build work **MUST** go through **BMad skills**, not ad-hoc chat execution. Rule: `.cursor/rules/runify-bmad-first.mdc`.  
User may say **no bmad** / **skip bmad** to opt out for that message.

**No heavy assumptions:** confirm with the user before locking behavior that affects product, roles, or data model — all agent tiers (cheap or frontier). Prefer one question over guessing.

Which document wins, and when to delete one: `_bmad-output/initiative-runify-icu/ARTIFACT-LIFECYCLE.md`.

## BMad (primary delivery loop)

This repo uses [BMad Method](https://docs.bmad-method.org/) as the AI harness. Skills live under `.agents/skills/`; shared runtime under `_bmad/`; plans and tickets under `_bmad-output/`.

| When you want… | Invoke |
| --- | --- |
| Setup, status, update, active initiative | **`bmad`** (e.g. “bmad status”, “switch initiative”) |
| Small or medium code change | **`bmad-build`** |
| Idea still fuzzy | **`bmad-forge-idea`** or **`bmad-brainstorming`** |
| Research before deciding | **`bmad-deep-recon`** |
| Product → spec → tickets → build | **`bmad-spec`**, **`bmad-ticket`**, then **`bmad-build`** |
| Agent instructions for this repo | **`bmad-project-context`** |
| Team overrides for BMad skills | **`bmad-customize`** |

**Active initiative:** `initiative-runify-icu` (see `_bmad/custom/config.user.toml` — personal, not committed). Artifacts: `_bmad-output/initiative-runify-icu/`.

**Refresh install:** `npx skills update -p -y` then ask **`bmad`** to run setup (or run `uv run .agents/skills/bmad/scripts/setup.py --project-root . --skill .agents/skills/bmad --root .agents/skills --status`).

## Knowledge base (Verasic / King context)

Relative symlink: `knowledge-base-of-king-the-user/` → `../_personal-space`. Index: [knowledge-base-of-king-the-user/AGENTS.md](./knowledge-base-of-king-the-user/AGENTS.md) when the target exists.

Use for company stack, portfolio, and preferences — not for BMad wiring (skills and `_bmad/` live here).

## Read before code

1. [Spec kernel](_bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md) and its companions: the build contract.
2. [Architecture spine](_bmad-output/initiative-runify-icu/architecture-runify-icu/architecture-runify-icu.md) (`AD-*`) and [namespaces](_bmad-output/initiative-runify-icu/architecture-runify-icu/namespaces.md).
3. [Shared language](_bmad-output/initiative-runify-icu/spec-runify-icu/glossary.md): use these terms with the PO and in UI copy.
4. [Ticket tree](_bmad-output/initiative-runify-icu/tickets.toml): what is built and what is next.

When writing specs, tickets, PRs, or comments: use **MUST / MUST NOT / MAY**, one testable criterion per bullet. Do not rely on chat history.

**v1 fence:** no integrations, public profile, groups, share cards, checkout. **Web only.**

## How the code is shaped

- **One public origin.** The browser only talks to `apps/web`; `src/proxy.ts` forwards `/api/*` to `apps/server` and `/notify/api/*` to `apps/notifications`. No CORS, no cross-site cookies.
- **Contracts first.** Change `packages/validation` (Zod) before a route or a form. Response shapes live there too; return ISO strings, never `Date`.
- **Roles are enforced only by the `allow` macro** in `modules/account/rbac/guard.ts`. `allow: []` means signed in. UI gates are convenience.
- **Errors:** throw `AppError`; never build an error body by hand.
- **Audit trail:** every admin change calls `recordAudit(tx, …)` from `modules/history` in the same transaction. One admin action MUST NOT send a runner more than one notice.
- **Timed work** is a plain function of database and time, listed in `modules/race/passes.ts`.
- **Files** go through `deps.storage` and `modules/race/files/store.ts`, never straight to disk or a bucket.
- **Domain events:** call `recordEvent(tx, …)` with the transaction that made the change. Never call notifications from a handler.
- **Cross-namespace calls** go through a submodule's `index.ts`, `api.ts` or `public.ts`. `bun run lint` fails otherwise.
- **Schema change:** edit `packages/db/src/schema`, run `bun run db:generate`, commit the migration. Domain tables spread `audit`.
- **Web calls** use `unwrap(api…)` with TanStack Query; `RequestError.fields` maps onto Mantine form errors.

## Policy

- Do not commit secrets (`.env`, `.github-agent.local`, tokens).
- Do not push to `main`; feature branches + PRs only (see Verasic governance block below).
- Validate boundaries with **Zod** on FE, BE, and shared packages — no alternate schema libraries.
- Keep BMad team customizations in `_bmad/custom/*.toml` (not `*.user.toml`).

## Where things are

- **Planning:** `_bmad-output/initiative-runify-icu/` (index: `initiative-runify-icu.md`)
- **Code:** `apps/`, `packages/`; map in [README](README.md)
- **Race import file:** [docs/import](docs/import/README.md). After changing its contract run `bun run docs:import-schema`.
- **Design system:** [DESIGN.md](DESIGN.md) (how it looks), [EXPERIENCE.md](EXPERIENCE.md) (how it behaves)
- **Deploy:** [docs/deploy.md](docs/deploy.md)
- **Versions, tags, releases:** [docs/release.md](docs/release.md); add user-visible changes to `Unreleased` in [CHANGELOG.md](CHANGELOG.md)
- Installed skills: BMad under `.agents/skills/` (`bmad-*`); Verasic under `.cursor/skills/` (`verasic-*`, **cursor** profile). Claude Code reads both through links in `.claude/`; see `CLAUDE.md`

## Running and verifying

- BMad runtime: **`uv`** + `_bmad/scripts/*`; after clone run **`bmad setup`** if `_bmad/` is stale.
- GitHub agent mutations: load env via `.cursor/skills/verasic-github-cli-init/scripts/load-gh-env.sh`, verify with `check-gh.sh` (not bare `gh auth status`).
- Setup and dev: [README](README.md). Before calling work done: `bun run lint`, `bun run check-types`, `bun run test`, and `bun run test:e2e` for UI changes.
- Tests run on throwaway databases created by `scripts/test.ts`; use the harness in `apps/server/src/test/harness.ts`.
- Required CI check name: **`ci`**.

## Conventions that differ from defaults

- Planned multi-session work: **`bmad-spec`** → **`bmad-ticket`** → **`bmad-build`**; small clear fixes: **`bmad-build`** alone.
- Web-only product — no desktop or native mobile apps in scope.

## Known pitfalls

- **`active_initiative`** is personal (`_bmad/custom/config.user.toml`, gitignored).
- Eden parses ISO strings into `Date` by default; the clients in `apps/web/src/lib/api.ts` turn that off. Do not create others.
- `.env` is for the apps. The GitHub token stays in `.github-agent.local`.
- Commit messages: the hook strips attribution trailers; see `verasic-git-commits-convention`.

<!-- /bmad:context -->

<!-- verasic-governance:start -->
## GitHub agent harness

- Load `GH_TOKEN` before any `gh` mutation: `source .cursor/skills/verasic-github-cli-init/scripts/load-gh-env.sh`.
- Verify with `bash .cursor/skills/verasic-github-cli-init/scripts/check-gh.sh` — never bare `gh auth status` in chat.
- Agents push **feature branches only**; never push to `main`.
- Prefer HTTPS remotes with fine-grained PAT when SSH is unavailable.

## Governance routing

Mutating GitHub operations (repo create, settings, branch protection, CI bootstrap, transfer prep) require the **verasic-github-governance** skill — read `references/governance-protocol.md` and follow `references/factory-protocol.md`.

Soft enforcement (hooks + CI culture + doctor) is the default on private Free plans. OpenTofu hard protection applies only when plan allows and `enable_hard_protection=true`.

Required CI status check name: **`ci`**.

Full spec: install **verasic-github-governance** from [verasic-skills](https://github.com/Milkywayrules/verasic-skills) (`skills/verasic-github-governance/SKILL.md`).
<!-- verasic-governance:end -->
