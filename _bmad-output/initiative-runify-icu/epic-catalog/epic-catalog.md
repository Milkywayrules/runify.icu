---
type: epic
title: "Anyone finds a race and trusts its details"
parent: initiative-runify-icu
covers: [CAP-1, CAP-5, CAP-9]
after: []
assignee: ""
risk: medium
---

# Anyone finds a race and trusts its details

## Description

The requirements are the cited `CAP-*` in the spec.

## Outcome

Race admins curate running and multisport races in-app; the public browses only what is published.

## Done when

1. An anonymous visitor filters published races by sport, city and month, and opens one.
2. A draft or unpublished edition or row returns 404 to the public.
3. An admin creates a sprint triathlon with swim, bike and run legs without database access.
4. Publishing without a title or any link is refused with a reason.

## Boundaries

Scope fence **AD-8**; namespace and import rules in `architecture-runify-icu/namespaces.md`.

## References

- spec — _bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md, section Capabilities
- architecture — _bmad-output/initiative-runify-icu/architecture-runify-icu/architecture-runify-icu.md
