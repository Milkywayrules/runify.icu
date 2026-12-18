---
type: epic
title: "The operator controls who can do what"
parent: initiative-runify-icu
covers: [CAP-4, CAP-8]
after: []
assignee: ""
risk: high
---

# The operator controls who can do what

## Description

The requirements are the cited `CAP-*` in the spec.

## Outcome

One bootstrap creates the first super-admin; every later role change happens in-app and is audited.

## Done when

1. Bootstrap creates one super-admin and does nothing on a second run.
2. A race admin gets 403 on ops routes, and a super-admin without race_admin gets 403 on catalog writes.
3. The last super-admin cannot be demoted.

## Boundaries

Scope fence **AD-8**; namespace and import rules in `architecture-runify-icu/namespaces.md`.

## References

- spec — _bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md, section Capabilities
- architecture — _bmad-output/initiative-runify-icu/architecture-runify-icu/architecture-runify-icu.md
