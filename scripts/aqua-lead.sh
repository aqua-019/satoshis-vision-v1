#!/usr/bin/env bash
# aqua-lead.sh — launch the L3 lead on the AQUA v6 settings.
# Opus 5.6 at max effort. On overload or server errors the chain moves the lead
# to Sonnet 5.6, and Sonnet seats to Opus 5.6.
#
# Usage (Git Bash, from the repo root):   ./scripts/aqua-lead.sh [claude args...]
# max is session-only (settings accept low to xhigh), so this launcher passes it.
# Lower it for one launch:  AQUA_EFFORT=xhigh ./scripts/aqua-lead.sh
# Every subagent pins its own model and effort; the lead's level does not flow down.
# Needs Claude Code 2.1.354 or later for the 5.6 models.

set -u
LEAD="claude-opus-5-6"
FALLBACK="claude-sonnet-5-6,claude-opus-5-6"
EFFORT="${AQUA_EFFORT:-max}"

# MinTTY (standalone Git Bash) needs winpty for an interactive terminal, and winpty
# can only launch real executables, so target the npm shim claude.cmd. The VS Code
# integrated terminal needs neither.
if command -v winpty >/dev/null 2>&1 && [ "${TERM_PROGRAM:-}" != "vscode" ]; then
  exec winpty claude.cmd --model "$LEAD" --effort "$EFFORT" --fallback-model "$FALLBACK" "$@"
else
  exec claude --model "$LEAD" --effort "$EFFORT" --fallback-model "$FALLBACK" "$@"
fi

# Headless: claude -p "<prompt>" --model claude-opus-5-6 --effort max --fallback-model claude-sonnet-5-6,claude-opus-5-6
