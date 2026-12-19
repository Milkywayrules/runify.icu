---
type: initiative
title: "Multi-race planners run their season from runify.icu"
parent: none
covers: [CAP-1, CAP-2, CAP-3, CAP-4, CAP-5, CAP-6, CAP-7, CAP-8, CAP-9, CAP-10, CAP-11, CAP-12, CAP-13, CAP-14, CAP-15, CAP-16, CAP-17, CAP-18, CAP-19, CAP-20, CAP-21, CAP-22, CAP-23, CAP-24, CAP-25, CAP-26, CAP-27]
after: []
assignee: ""
status: in-progress
risk: medium
---

# Multi-race planners run their season from runify.icu

## Description

A runner who enters five or more races a year stops keeping notes and spreadsheets: they find races in a curated catalog, save the exact category, and see live details, changes, clashes and deadlines in one private hub. The [spec](./spec-runify-icu/spec-runify-icu.md) is the contract.

## Outcome

The PO plans the 2027 season, a sprint triathlon and a marathon included, in runify.icu instead of a spreadsheet; the spec's success signal is the measure.

## Done when

1. The PO curates, saves and tracks their own 2027 races on a deployed instance for a month without a spreadsheet.
2. One race suggested by someone else goes from form to published catalog entry.
3. A changed race date reaches exactly the runners who saved it.
4. Every `CAP-*` is live for signed-in runners.

## Boundaries

The v1 scope fence in **AD-8** holds: no integrations, public profile, groups, share cards, or checkout. Tracer path: admin publishes a race, runner saves it, admin moves the date, runner is told.

## References

Read in this order:

1. spec — [`spec-runify-icu/spec-runify-icu.md`](./spec-runify-icu/spec-runify-icu.md) and its companions (build contract, wins over the rest)
2. architecture — [`architecture-runify-icu/architecture-runify-icu.md`](./architecture-runify-icu/architecture-runify-icu.md), [`namespaces.md`](./architecture-runify-icu/namespaces.md)
3. design — [`DESIGN.md`](../../DESIGN.md), [`EXPERIENCE.md`](../../EXPERIENCE.md), [prototype](./design-explorations/2026-12-19-combined.html)
4. brief — [`brief-runify-icu/brief-runify-icu.md`](./brief-runify-icu/brief-runify-icu.md), [`addendum.md`](./brief-runify-icu/addendum.md), [`diagrams.md`](./brief-runify-icu/diagrams.md)
5. breakdown — [`tickets.toml`](./tickets.toml) and the `epic-*` folders
6. policy — [`ARTIFACT-LIFECYCLE.md`](./ARTIFACT-LIFECYCLE.md); lineage only — [`forge-runify-icu/`](./forge-runify-icu/)

## Notes

- Decision: work locally until the PO returns to GitHub (PO, 2026-12-18).
- Decision: PO delegated gap-fixing and complementary features to the tech lead (2026-12-18).
- Decision: CAP-9 to CAP-13 confirmed; v1 accepted on the tech lead's checks (PO, 2026-12-19). Deploy is still open.
- Decision: mail goes through Resend from email.dioilham.com until runify has its own domain (PO, 2026-12-19).
- What comes after v1, ranked: [`roadmap.md`](./roadmap.md).
