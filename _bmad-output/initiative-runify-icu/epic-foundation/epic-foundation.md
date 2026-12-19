---
type: epic
title: "A contributor runs the whole product locally"
parent: initiative-runify-icu
covers: [CAP-2]
after: []
assignee: ""
risk: medium
---

# A contributor runs the whole product locally

## Description

The requirements are the cited `CAP-*` in the spec.

## Outcome

One command starts web, API, notifications and Postgres; sign-in works end to end with real email links.

## Done when

1. `bun run dev` serves all three apps from a clean clone after the documented setup.
2. Sign-up, email verification, magic link and password reset work from delivered mail.
3. `bun run lint`, `check-types`, `test` and `build` pass, and CI runs the same commands.
4. A forbidden cross-namespace import fails `lint`.

## Boundaries

Scope fence **AD-8**; namespace and import rules in `architecture-runify-icu/namespaces.md`.

## References

- spec — _bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md, section Capabilities
- architecture — _bmad-output/initiative-runify-icu/architecture-runify-icu/architecture-runify-icu.md
