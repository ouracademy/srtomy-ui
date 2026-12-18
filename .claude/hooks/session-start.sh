#!/usr/bin/env bash
# SessionStart hook for Claude Code on the web: a cloud session starts from a fresh clone with no
# node_modules, where the format and lint hooks would silently do nothing and the git hooks (husky,
# installed by `prepare`) would not exist.
set -euo pipefail

[[ "${CLAUDE_CODE_REMOTE:-}" = "true" ]] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}"

command -v pnpm >/dev/null || corepack enable
# Its output would go into the conversation: only errors are kept.
pnpm install --frozen-lockfile --reporter=silent >&2
