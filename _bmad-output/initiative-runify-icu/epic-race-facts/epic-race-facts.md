---
type: epic
title: "A race carries every fact the new screens need"
parent: initiative-runify-icu
covers: [CAP-14, CAP-18, CAP-19, CAP-20, CAP-22]
after: []
assignee: ""
risk: high
---

# A race carries every fact the new screens need

## Description

The server side of v2.0: new race facts, derived dates and fees, the audit trail and finish times. The requirements are the cited `CAP-*` in the spec.

## Done when

1. A race with three phases and two pack windows reads back with derived dates and fees.
2. Every admin change leaves one audit record that the database refuses to edit.
3. One admin change sends one notice per runner.

## Boundaries

No uploads, memories, notices, email alerts or audit screen in v2.0. Import rules in `architecture-runify-icu/namespaces.md`.

## References

- spec — _bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md, section Capabilities
- look and behaviour — DESIGN.md, EXPERIENCE.md
