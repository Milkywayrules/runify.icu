---
type: artifact-policy
initiative: initiative-runify-icu
---

# Artifact lifecycle — BMad is the system of record

Chat is intake. Durable product and planning truth lives in this folder, and once code exists, in the code.

| Path | Skill | Use |
| --- | --- | --- |
| `spec-runify-icu/` | `bmad-spec` | **Build contract.** Wins over every file below |
| `architecture-runify-icu/` | `bmad-architecture` | Boundaries and `AD-*` |
| `tickets.toml`, `epic-*/` | `bmad-ticket` | What is built and what is next |
| `DESIGN.md`, `EXPERIENCE.md` (repo root) | `bmad-ux` | How it looks and behaves. At the root, next to `PRODUCT.md`, where design tools look |
| `design-explorations/` | `bmad-ux` | The approved prototype only |
| `brief-runify-icu/` | `bmad-product-brief` | Why, scope fence |
| `forge-runify-icu/` | `bmad-forge-idea` | Lineage only |

## Rules

- **MUST NOT** keep two live documents for the same decision. Delete the superseded one; git keeps history.
- **MUST** record decisions in the owning folder's `.memlog.md`, then re-render the document.
- **MUST** update `initiative-runify-icu.md` when an artifact is added or retired.
- **MAY** add a `diagrams.md` companion; diagrams use `flowchart` or `sequenceDiagram` only (IDE-safe).

The pre-BMad archive (`CANONICAL.md`, `stack-proposal.md`) was deleted on 2026-12-18 after the spec absorbed it.
