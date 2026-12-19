---
type: epic
title: "Runners hear about changes to their races, and only theirs"
parent: initiative-runify-icu
covers: [CAP-7]
after: []
assignee: ""
risk: high
---

# Runners hear about changes to their races, and only theirs

## Description

The requirements are the cited `CAP-*` in the spec.

## Outcome

Edits to a saved race reach exactly its savers, even when the notification service was down at the time.

## Done when

1. A fee or date change creates one inbox item per active saver and none for anyone else.
2. Replaying an event creates no duplicate.
3. Events written while notifications is down arrive after it returns.

## Boundaries

Scope fence **AD-8**; namespace and import rules in `architecture-runify-icu/namespaces.md`.

## References

- spec — _bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md, section Capabilities
- architecture — _bmad-output/initiative-runify-icu/architecture-runify-icu/architecture-runify-icu.md
