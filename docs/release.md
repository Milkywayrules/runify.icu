# Releases

One version covers the whole product: web, server and notifications ship together. It lives in the root `package.json`; the workspaces stay at `0.0.0` because nothing is published to npm.

## Version numbers

`MAJOR.MINOR.PATCH`, read from the user's side:

| Part | Goes up when | Example |
| --- | --- | --- |
| MAJOR | A planned product generation, or a change that needs manual work to upgrade | v2 |
| MINOR | New things people can do | Registration alerts |
| PATCH | Fixes only | Wrong date in a reminder |
| `-rc.N` | A candidate being tried before release | `1.0.0-rc.1` |

## Git

- Work happens on `feat/*` and `fix/*` branches and reaches `main` through a pull request with a green `ci`.
- Tags are annotated and named `vX.Y.Z`. A final tag MUST sit on a commit in `main`. A candidate tag MAY sit on a feature branch.
- A published tag MUST NOT move. Fix forward with a new version.

## Steps

1. Candidate: move `Unreleased` notes in [CHANGELOG.md](../CHANGELOG.md) under `X.Y.Z-rc.1` with the date, and set the same version in the root `package.json`.
2. Run `bun run lint`, `bun run check-types`, `bun run test` and `bun run test:e2e`.
3. Commit as `chore(release): vX.Y.Z-rc.1`, then `git tag -a vX.Y.Z-rc.1 -m "runify X.Y.Z-rc.1"`.
4. Deploy the candidate to staging ([deploy.md](deploy.md)) and walk the main path: publish a race, save it, move its date, read the alert.
5. Problems: fix them and cut `-rc.2`. None: open the release pull request with the final version and changelog heading, and merge it.
6. On `main`: `git tag -a vX.Y.Z -m "runify X.Y.Z"`, push the tag, deploy that tag to production.
7. Publish a GitHub release from the tag with the changelog section as its text. Mark candidates as pre-release.

## When production breaks

- Redeploy the previous tag. Migrations only add things, so older code keeps working with a newer database. A migration that removes or renames something MUST wait until the release after the code stopped using it.
- Then branch `fix/*` from `main`, and release a PATCH.
