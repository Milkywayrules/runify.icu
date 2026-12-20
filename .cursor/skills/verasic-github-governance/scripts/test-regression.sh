#!/usr/bin/env bash
set -euo pipefail

unset GH_TOKEN GH_REPO GITHUB_TOKEN 2>/dev/null || true

SKILL_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_HOOKS=".github/verasic-governance/hooks"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

pass=0
fail=0

# output checks: capture into a variable, then grep it. piping a live script into
# `grep -q` closes the pipe on the first match; under pipefail the writer can die
# with SIGPIPE (141) and fail the assert at random.
assert() {
  local name="$1" cmd="$2"
  if ( eval "$cmd" ); then
    echo "PASS: $name"
    pass=$((pass + 1))
  else
    echo "FAIL: $name"
    fail=$((fail + 1))
  fi
}

assert_fail() {
  local name="$1" cmd="$2"
  if ( eval "$cmd" ); then
    echo "FAIL (expected error): $name"
    fail=$((fail + 1))
  else
    echo "PASS: $name"
    pass=$((pass + 1))
  fi
}

setup_repo() {
  local dir="$1"
  mkdir -p "$dir/.cursor/skills"
  cp -r "$SKILL_ROOT" "$dir/.cursor/skills/verasic-github-governance"
  cp -r "$(dirname "$SKILL_ROOT")/verasic-git-commits-convention" "$dir/.cursor/skills/verasic-git-commits-convention" 2>/dev/null || true
  cd "$dir"
  git init -q -b main
  git remote add origin git@github.com:Milkywayrules/governance-test.git
  chmod +x .cursor/skills/verasic-github-governance/scripts/*.sh 2>/dev/null || true
  chmod +x .cursor/skills/verasic-github-governance/hooks/* 2>/dev/null || true
}

BOOT=".cursor/skills/verasic-github-governance/scripts/bootstrap-repo.sh"

mkdir -p "$TMP/repo"
setup_repo "$TMP/repo"

chmod +x .cursor/skills/verasic-github-governance/scripts/*.sh
chmod +x .cursor/skills/verasic-github-governance/hooks/*

assert "doctor fails before bootstrap" \
  "bash .cursor/skills/verasic-github-governance/scripts/doctor.sh >/dev/null 2>&1; rc=\$?; [[ \$rc -eq 2 ]]"

assert "bootstrap creates CONTRIBUTING" \
  "bash $BOOT >/dev/null && test -f CONTRIBUTING.md"

assert "bootstrap creates ci workflow" \
  "test -f .github/workflows/ci.yml"

assert "ci workflow has marker and jobs.ci" \
  "grep -q 'verasic-governance-ci: managed' .github/workflows/ci.yml && grep -qE '^[[:space:]]{2}ci:[[:space:]]*$' .github/workflows/ci.yml"

assert "bootstrap merges AGENTS.md block" \
  "test -f AGENTS.md && grep -q 'verasic-governance:start' AGENTS.md"

assert "bootstrap copies repo-local hooks" \
  "test -x $REPO_HOOKS/pre-push && test -x $REPO_HOOKS/pre-commit"

assert "bootstrap idempotent" \
  "bash $BOOT >/dev/null 2>&1; test \$(grep -c '^# Contributing' CONTRIBUTING.md) -eq 1"

assert "lefthook uses repo-local paths" \
  "grep -q '$REPO_HOOKS/pre-push' lefthook.yml && grep -q '$REPO_HOOKS/pre-commit' lefthook.yml"

assert "lefthook pre-push forwards stdin" \
  "grep -qE 'use_stdin:[[:space:]]*true' lefthook.yml"

assert "doctor passes with lefthook.yml" \
  "test -f lefthook.yml && bash .cursor/skills/verasic-github-governance/scripts/doctor.sh; rc=\$?; [[ \$rc -eq 0 ]]"

DOCTOR=".cursor/skills/verasic-github-governance/scripts/doctor.sh"
assert "doctor reports matching hook copies" \
  "out=\$(bash $DOCTOR 2>&1) && grep -q 'ok — pre-push hook matches' <<<\"\$out\" && grep -q 'ok — pre-commit hook matches' <<<\"\$out\" && ! grep -q 'hook differs' <<<\"\$out\""

for hook in pre-push pre-commit; do
  echo '# local edit' >> "$REPO_HOOKS/$hook"
  assert "doctor warns on changed $hook copy and still exits 0" \
    "out=\$(bash $DOCTOR 2>&1) && grep -q 'WARN — $hook hook differs' <<<\"\$out\" && grep -q 'doctor: PASS' <<<\"\$out\""
  assert "doctor update command restores $hook" \
    "eval \"\$(bash $DOCTOR 2>&1 | sed -n 's/^doctor:   update: //p')\" && cmp -s $REPO_HOOKS/$hook .cursor/skills/verasic-github-governance/hooks/$hook && test -x $REPO_HOOKS/$hook"
done

assert "wire-hooks wires commit-msg when skill present" \
  "bash .cursor/skills/verasic-github-governance/scripts/wire-hooks.sh >/dev/null && grep -q '.cursor/skills/verasic-git-commits-convention/hooks/commit-msg' lefthook.yml"

# CI conflict exit 2
mkdir -p "$TMP/conflict"
setup_repo "$TMP/conflict"
mkdir -p .github/workflows
printf 'name: foreign\non: push\njobs:\n  x:\n    runs-on: ubuntu-latest\n    steps:\n      - run: true\n' > .github/workflows/foreign.yml
assert "foreign CI exits 2 without strategy" \
  "bash $BOOT >/dev/null 2>&1; rc=\$?; [[ \$rc -eq 2 ]]"

assert "ci-strategy skip leaves foreign workflow" \
  "bash $BOOT --ci-strategy=skip >/dev/null && grep -q 'name: foreign' .github/workflows/foreign.yml && ! test -f .github/workflows/ci.yml"

mkdir -p "$TMP/replace"
setup_repo "$TMP/replace"
mkdir -p .github/workflows
printf 'name: foreign\non: push\njobs:\n  x:\n    runs-on: ubuntu-latest\n    steps:\n      - run: true\n' > .github/workflows/foreign.yml
assert "ci-strategy replace writes ci.yml" \
  "bash $BOOT --ci-strategy=replace >/dev/null && test -f .github/workflows/ci.yml && grep -q 'verasic-governance-ci: managed' .github/workflows/ci.yml"

# Turborepo detection
mkdir -p "$TMP/turbo"
setup_repo "$TMP/turbo"
printf '{}\n' > turbo.json
assert "turbo.json selects turborepo CI template" \
  "bash $BOOT >/dev/null && grep -q 'bunx turbo run lint' .github/workflows/ci.yml && grep -qE '^[[:space:]]{2}ci:[[:space:]]*$' .github/workflows/ci.yml"

# pre-push blocks main
git config user.email t@t
git config user.name t
echo ok > README.md
git add README.md
git commit -qm 'chore: seed'
assert_fail "pre-push blocks main" \
  "printf '%s\n' 'refs/heads/main abc refs/heads/main def' | bash $REPO_HOOKS/pre-push origin git@github.com:x/y.git"

assert "pre-push bypass allows main" \
  "VERASIC_GOVERNANCE_BYPASS=1 bash $REPO_HOOKS/pre-push origin git@github.com:x/y.git </dev/null"

git checkout -q -b feat/ok
echo x >> README.md
git add README.md
git commit -qm 'feat: change'
assert "pre-push allows feature branch" \
  "printf '%s\n' 'refs/heads/feat/ok abc refs/heads/feat/ok def' | bash $REPO_HOOKS/pre-push origin git@github.com:x/y.git"

assert "pre-commit exits 0 on feature branch" \
  "bash $REPO_HOOKS/pre-commit"

# real pushes through the hook: the destination decides, not the source branch
git init -q --bare "$TMP/remote.git"
hook_push() {
  git -c core.hooksPath="$REPO_HOOKS" push --dry-run "$TMP/remote.git" "$@" 2>&1
}
assert_blocked() {
  local name="$1"
  shift
  local out rc=0
  out="$(hook_push "$@")" || rc=$?
  assert "$name" "[[ $rc -ne 0 ]] && grep -q \"direct push to 'main' blocked\" <<<\"\$out\""
}

assert_blocked "pre-push blocks main:main" main:main
assert_blocked "pre-push blocks other branch to main via refspec" feat/ok:refs/heads/main
assert_blocked "pre-push blocks HEAD to main" HEAD:refs/heads/main
assert_blocked "pre-push blocks source expression with spaces" 'HEAD@{0 days ago}:refs/heads/main'
assert_blocked "pre-push blocks main among several refs" feat/ok:refs/heads/feat/ok feat/ok:refs/heads/main

assert "pre-push allows main to another branch" \
  "hook_push main:refs/heads/uji >/dev/null"

assert "pre-push allows branch name ending in main" \
  "hook_push feat/ok:refs/heads/feat/main >/dev/null"

assert "pre-push bypass allows refspec to main" \
  "VERASIC_GOVERNANCE_BYPASS=1 hook_push feat/ok:refs/heads/main >/dev/null"

# short destination resolves only once the remote has the branch
VERASIC_GOVERNANCE_BYPASS=1 git push -q "$TMP/remote.git" main:refs/heads/main
assert_blocked "pre-push blocks HEAD:main" HEAD:main
assert_blocked "pre-push blocks deleting main" :main

git checkout -q main
assert "pre-commit warns on main" \
  "out=\$(bash $REPO_HOOKS/pre-commit 2>&1) && grep -q 'prefer feature branches' <<<\"\$out\""

assert "templates integrity" \
  "test -f .cursor/skills/verasic-github-governance/templates/.github/workflows/ci-turborepo.yml"

assert "detect-posture fixture soft-incomplete" \
  "out=\$(VERASIC_GOVERNANCE_POSTURE_FIXTURE=soft-incomplete bash .cursor/skills/verasic-github-governance/scripts/detect-posture.sh) && grep -q '^posture: soft-incomplete' <<<\"\$out\""

assert "detect-posture fixture hard-eligible" \
  "out=\$(VERASIC_GOVERNANCE_POSTURE_FIXTURE=hard-eligible bash .cursor/skills/verasic-github-governance/scripts/detect-posture.sh) && grep -q '^posture: hard-eligible' <<<\"\$out\""

assert "detect-posture fixture hard-eligible recommends OpenTofu" \
  "out=\$(VERASIC_GOVERNANCE_POSTURE_FIXTURE=hard-eligible bash .cursor/skills/verasic-github-governance/scripts/detect-posture.sh) && grep -q 'posture_recommendation:' <<<\"\$out\""

assert "detect-posture emits tier after bootstrap" \
  "out=\$(env -u GH_TOKEN -u GITHUB_TOKEN -u GH_REPO bash .cursor/skills/verasic-github-governance/scripts/detect-posture.sh) && grep -q '^posture:' <<<\"\$out\""

assert "doctor includes posture after bootstrap" \
  "out=\$(env -u GH_TOKEN -u GITHUB_TOKEN -u GH_REPO bash .cursor/skills/verasic-github-governance/scripts/doctor.sh 2>&1); grep -q '^doctor: posture:' <<<\"\$out\" || { echo \"DEBUG doctor out:\"; echo \"\$out\"; false; }"

echo "---"
echo "regression: $pass passed, $fail failed"
[[ "$fail" -eq 0 ]]
