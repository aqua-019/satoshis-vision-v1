#!/usr/bin/env bash
# gate-selftest.sh - break test for stop-gate.sh. Builds throwaway repos and checks both polarities:
# every case names a tree the gate must pass or must fail. Exit 0 only when all cases behave.
set -u
GATE=$(cd "$(dirname "$0")" && pwd)/stop-gate.sh
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
export TMPDIR="$W/tmp"; mkdir -p "$TMPDIR"
unset CLAUDE_PROJECT_DIR GATE_BASE
bad=0; n=0
g() { git -c user.name=t -c user.email=t@t -c init.defaultBranch=main -c commit.gpgsign=false -c core.autocrlf=false "$@" >/dev/null 2>&1; }
ho() { # file id status title box-lines...
  local f=$1 id=$2 st=$3 ti=$4; shift 4
  { printf -- '---\ntask_id: %s\nstatus: %s   # note\narchived: %s\n---\n\n# %s\n\n## 5 · DONE-CRITERIA\n' "$id" "$st" "${ARCH:-false}" "$ti"; printf '%s\n' "$@"; printf '\n## 6 · VERIFY\n- [ ] not a criterion\n'; } > "$f"; }
repo() { R="$W/r$n"; mkdir -p "$R/handoffs"; cd "$R" || exit 1; g init; echo x > a; : > handoffs/LOG.md
  ho handoffs/HANDOFF-OLD.md OLD-1 done "old" "- [ ] left open long ago"; g add -A; g commit -m base; g checkout -b feat/x; }
run() { printf '%s' "$1" | bash "$GATE" >"$W/out" 2>"$W/err"; echo $?; }
IN0='{"session_id":"s1","stop_hook_active":false,"background_tasks":[]}'
IN1='{"session_id":"s1","stop_hook_active":true,"background_tasks":[]}'
want() { n=$((n+1)); if [ "$2" = "$3" ] && { [ -z "${4:-}" ] || cat "$W/out" "$W/err" | grep -q -- "$4"; }; then echo "ok   $1"; else bad=$((bad+1)); echo "FAIL $1: exit $2, wanted $3 with '${4:-}'"; sed 's/^/     /' "$W/out" "$W/err" | head -8; fi; }

repo; want "untouched branch passes, says so" "$(run "$IN0")" 0 "no active handoff"
repo; ho handoffs/HANDOFF-A.md A-1 in_progress "a" "- [x] one" "- [ ] two"; want "open box blocks" "$(run "$IN0")" 2 "1 open"
repo; ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] one" "- [ ] two"; want "flipping status to done does not hide it" "$(run "$IN0")" 2 "1 open"
repo; ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] one" "- [ ] two"; g add -A; g commit -m w; touch handoffs/HANDOFF-OLD.md; want "newer file time does not re-point it" "$(run "$IN0")" 2 "HANDOFF-A"
repo; ARCH=true ho handoffs/HANDOFF-A.md A-1 done "a" "- [ ] two"; want "archiving does not hide it" "$(run "$IN0")" 2 "1 open"
repo; echo "OLD-1 · done · link" >> handoffs/LOG.md; want "a LOG line pulls its handoff in" "$(run "$IN0")" 2 "logged"
repo; ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] one" "- [ ] Branch pushed · PR opened via gh"; want "all closed passes with a count" "$(run "$IN0")" 0 "evaluated 2 boxes in 1 handoffs, 0 open, 1 left for the PR step"
repo; ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] one" "- [ ] Pushed, the draft pull request into main open, and CI green"; want "other wordings of the PR box count apart" "$(run "$IN0")" 0 "1 left for the PR step"
repo; ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] one" "- [ ] the price panel opens at 360px"; want "a box that only says opens still blocks" "$(run "$IN0")" 2 "1 open"
repo; ho handoffs/HANDOFF-A.md A-1 in_progress "a" "no boxes here"; want "zero boxes blocks" "$(run "$IN0")" 2 "nothing to evaluate"
repo; ho handoffs/HANDOFF-A.md A-1 open "a" "- [ ] one"; want "a handoff nobody started does not block" "$(run "$IN0")" 0 "1 handoffs not started"
repo; ho handoffs/HANDOFF-A.md A-1 blocked "a" "- [ ] one"; want "blocked is a valid exit" "$(run "$IN0")" 0 "1 waived"
repo; ho handoffs/HANDOFF-A.md A-1 done "PARTIAL: a" "- [ ] one"; want "PARTIAL title is honoured" "$(run "$IN0")" 0 "1 waived"
repo; ho handoffs/HANDOFF-A.md A-1 in_progress "a" "- [ ] two"
want "try 1 blocks" "$(run "$IN0")" 2 "try 1 of 3"; want "try 2 blocks" "$(run "$IN1")" 2 "try 2 of 3"; want "try 3 blocks" "$(run "$IN1")" 2 "try 3 of 3"
want "then NOT CONVERGING" "$(run "$IN1")" 0 "NOT CONVERGING"; want "a new turn starts again at 1" "$(run "$IN0")" 2 "try 1 of 3"
want "waiting on a subagent is not an exit" "$(run '{"session_id":"s1","background_tasks":[{"id":"1","type":"subagent","status":"running","description":"x"}]}')" 0 "still running"
want "a dev server in the background does not disarm it" "$(run '{"session_id":"s1","background_tasks":[{"id":"1","type":"shell","status":"running","description":"dev"}]}')" 2 "1 open"
repo; mkdir scripts; echo 'echo boom; exit 3' > scripts/check.sh; ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] one"; want "a failing check.sh blocks" "$(run "$IN0")" 2 "boom"
echo 'exit 0' > scripts/check.sh; want "a passing check.sh passes" "$(run "$IN0")" 0 "check.sh passed"
n=$((n+1)); mkdir -p "$W/plain"; cd "$W/plain" || exit 1; want "a folder with no handoffs passes, says so" "$(run "$IN0")" 0 "nothing to check"
repo; ho handoffs/HANDOFF-A.md A-1 done "a" "- [ ] two"; g add -A; g commit -m w
GATE_BASE=main bash "$GATE" --ci >"$W/out" 2>"$W/err"; want "CI fails on an open box" $? 1 "1 open"
ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] two"; g add -A; g commit -m w2
GATE_BASE=main bash "$GATE" --ci >"$W/out" 2>"$W/err"; want "CI passes when closed" $? 0 "0 open"
# two base branches: feat/x is cut from v7 and merges main, which carries its own finished handoff
two() { repo; g checkout main; ho handoffs/HANDOFF-M.md M-1 done "m" "- [ ] left open on main"; echo "M-1 · done · link" >> handoffs/LOG.md; g add -A; g commit -m m
  g checkout feat/x; for i in 1 2 3; do echo $i > v$i; g add -A; g commit -m v$i; done; g update-ref refs/remotes/origin/v7 HEAD; g merge --no-edit main; }
two; ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] two"; g add -A; g commit -m w
GATE_BASE=origin/v7 bash "$GATE" --ci >"$W/out" 2>"$W/err"; want "CI: a handoff merged in from main does not count" $? 0 "1 left out"
want "hook: the same" "$(run "$IN0")" 0 "0 open"
ho handoffs/HANDOFF-A.md A-1 done "a" "- [ ] two"; g add -A; g commit -m w2
GATE_BASE=origin/v7 bash "$GATE" --ci >"$W/out" 2>"$W/err"; want "CI: this branch's own open box still does" $? 1 "1 open"
g update-ref refs/remotes/origin/v7-side HEAD; GATE_BASE=origin/v7 bash "$GATE" --ci >"$W/out" 2>"$W/err"; want "CI: a pushed work branch named v7-side is not a base" $? 1 "1 open"
two; ho handoffs/HANDOFF-M.md M-1 done "m" "- [ ] left open on main" "- [ ] added here"; g add -A; g commit -m w
GATE_BASE=origin/v7 bash "$GATE" --ci >"$W/out" 2>"$W/err"; want "CI: a merged handoff this branch then edits counts" $? 1 "2 open"
repo; ARCH=true ho handoffs/HANDOFF-OLD.md OLD-1 done "old" "- [ ] left open long ago"; echo "closing note" >> handoffs/HANDOFF-OLD.md; want "archiving a finished handoff does not count" "$(run "$IN0")" 0 "1 left out"
repo; g checkout main; ho handoffs/HANDOFF-P.md P-1 in_progress "p" "- [ ] another session's"; g add -A; g commit -m p; g checkout feat/x; g merge main; want "another session's handoff, in progress on main, does not count" "$(run "$IN0")" 0 "1 left out"
repo; ho handoffs/HANDOFF-OLD.md OLD-1 in_progress "old" "- [ ] left open long ago"; want "reopening it does" "$(run "$IN0")" 2 "1 open"
repo; ho handoffs/HANDOFF-A.md A-1 done "a" "- [x] two"; g add -A; g commit -m w
GATE_BASE=nope bash "$GATE" --ci >"$W/out" 2>"$W/err"; want "CI fails when it cannot find the base" $? 1 "no base ref"
echo "gate self-test: $bad failed"
[ "$bad" -eq 0 ]
