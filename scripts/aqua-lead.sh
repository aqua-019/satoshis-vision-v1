#!/usr/bin/env bash
# aqua-lead.sh — launch the L3 lead on the AQUA v5 settings.
# Policy: Opus 5.5 at max effort. Sonnet 5.5 is the fallback on overload or
# server errors only. Fable 5.1 stays a manual escalation (it bills credits),
# and only after Opus 5.5 at xhigh has failed once on a named blocker.
#
# Usage (Git Bash, from the repo root):   ./scripts/aqua-lead.sh [claude args...]
# Effort: max is session-only (settings files accept only low..xhigh), so this
# launcher passes it. Override per launch:  AQUA_EFFORT=xhigh ./scripts/aqua-lead.sh
# Every subagent seat pins its own effort in its frontmatter; the lead's level
# does not flow down to them.

set -u
LEAD="claude-opus-5-5"
FALLBACK="claude-sonnet-5-5"
EFFORT="${AQUA_EFFORT:-max}"

# MinTTY (standalone Git Bash) needs winpty for an interactive terminal —
# and winpty can only launch real executables, so target the npm shim
# claude.cmd, not the extensionless `claude` shell shim. The VS Code
# integrated terminal needs neither.
if command -v winpty >/dev/null 2>&1 && [ "${TERM_PROGRAM:-}" != "vscode" ]; then
  exec winpty claude.cmd --model "$LEAD" --effort "$EFFORT" --fallback-model "$FALLBACK" "$@"
else
  exec claude --model "$LEAD" --effort "$EFFORT" --fallback-model "$FALLBACK" "$@"
fi

# Headless equivalent for scripted/outer loops (fleet, cron):
#   claude -p "<prompt>" --model claude-opus-5-5 --effort max --fallback-model claude-sonnet-5-5
