@AGENTS.md

# Claude Code

AGENTS.md is shared with Cursor and holds every project rule. This file only adds what is specific to Claude Code. Put a rule that applies to both in AGENTS.md.

## Setup

- `.claude/skills` and `.claude/agents` are links into `.agents/` and `.cursor/`. Edit the originals, never a copy. Other BMad skills stay in `.agents/skills/`; read their `SKILL.md` directly when needed.
- Cursor's always-on rules live in `.cursor/rules/*.mdc`. They apply here too: read `runify-bmad-first.mdc` before planning, `verasic-git-commits-convention.mdc` before the first commit.

## Working style

- The PO writes in mixed English and Indonesian. Answer in plain, simple English.
- Token budget is limited. Work inline; start subagents only when the PO asks, two at most.
- Ask before adding a product feature. Settle technical details yourself and record them in the spec.
- Touch nothing outside this repo. Stop only the processes you started.

## Commands that behave differently here

- `bun install --ipv4-first`: a plain install hangs on this WSL machine.
- `bun run dev` serves http://localhost:3100. Ports 3000, 3001, 3002 and 3010 belong to other projects.
- `bun run test:e2e` builds the web app first; `E2E_SKIP_BUILD=1` reuses the last build.
- Development mail is written to `.data/mail`, one JSON file per message, link included.

## UI work

- Read `PRODUCT.md`, `DESIGN.md` and `EXPERIENCE.md`, then the `impeccable` skill. Phone width (390 px) comes first.
- Look at the rendered page at 390 and 1280 px, light and dark, before calling it done.
