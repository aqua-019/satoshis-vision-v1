#!/usr/bin/env bash
# stop-gate.sh - AQUA v6 gate. One script, two callers:
#   Stop hook:  reads the hook JSON on stdin. Exit 0 = may stop. Exit 2 = open work, listed on stderr.
#   CI:         stop-gate.sh --ci   Exit 0 = pass. Exit 1 = open work. Base ref in GATE_BASE.
#
# What it checks: the section 5 boxes of every handoff this branch worked on, then scripts/check.sh.
# A handoff counts as worked on when this branch changed the file, when this branch added a LOG.md line
# carrying its task_id, or when it says status: in_progress. File times are not used, and flipping
# status: to done does not hide open boxes.
# Handoffs and LOG lines that came in by merging another base branch (main, v7) were judged there. A changed
# handoff is left out when its status, title and section 5 equal the copy on a base branch, so archiving an
# old one does not count either. The tally says how many were left out.
#
# Passes with a count, never silently. Blocks at most 3 times per turn, then reports NOT CONVERGING,
# because an impossible box should reach the operator instead of looping.
# The box about opening the PR is conventional: the PR opens after the final stop, so it is counted apart.

set -u
PRBOX='(pull request|(^|[^a-z])pr([^a-z]|$)).*(open|draft)|(open|draft).*(pull request|(^|[^a-z])pr([^a-z]|$))'
MODE=hook; [ "${1:-}" = "--ci" ] && MODE=ci
CAP=3
IN=""
if [ "$MODE" = hook ] && [ ! -t 0 ]; then IN=$(cat | tr -d '\r\n'); fi

json_str() { printf '%s' "$IN" | sed -n 's/.*"'"$1"'"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n 1; }
esc() { printf '%s' "$1" | tr '\n\t' '  ' | sed 's/\\/\\\\/g; s/"/\\"/g'; }
pass() { # $1 text, $2 = show -> visible line in the session
  if [ "$MODE" = hook ] && [ "${2:-}" = show ]; then printf '{"systemMessage":"%s"}\n' "$(esc "$1")"; else echo "$1"; fi
  exit 0
}

# ---- where are we
root="${CLAUDE_PROJECT_DIR:-$PWD}"
cd "$root" 2>/dev/null || pass "gate: cannot open project folder $root - nothing was checked" show
top=$(git rev-parse --show-toplevel 2>/dev/null) && [ -n "$top" ] && cd "$top"
root=$PWD

# ---- the machine-wide copy steps aside when the repo wires its own
if [ "$MODE" = hook ]; then
  me=$(cd "$(dirname "$0")" 2>/dev/null && pwd)/$(basename "$0")
  mine="$root/.claude/hooks/stop-gate.sh"
  if [ -f "$mine" ] && [ ! "$me" -ef "$mine" ] && grep -q 'stop-gate\.sh' "$root/.claude/settings.json" 2>/dev/null; then
    pass "gate: this repo runs its own .claude/hooks/stop-gate.sh - machine copy stepped aside"
  fi
fi

ls handoffs/HANDOFF-*.md >/dev/null 2>&1 || pass "gate: no handoffs/HANDOFF-*.md in $root - nothing to check"

# ---- a stop that only waits for running agents is not an exit
if [ "$MODE" = hook ]; then
  bg=$(printf '%s' "$IN" | sed -n 's/.*"background_tasks"[[:space:]]*:[[:space:]]*\[\(.*\)/\1/p')
  if printf '%s' "$bg" | grep -Eq '"type"[[:space:]]*:[[:space:]]*"(subagent|workflow|teammate|cloud session)"[^}]*"status"[[:space:]]*:[[:space:]]*"(running|pending|in_progress)"'; then
    pass "gate: agents still running - checked again when they finish"
  fi
fi

# ---- base branches that exist here, then the nearest one: the ref this branch most recently left
mb=""; best=""; bases=""
if git rev-parse -q --verify HEAD >/dev/null 2>&1; then
  here=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
  for r in ${GATE_BASE:-} origin/HEAD origin/main origin/master $(git for-each-ref --format='%(refname:short)' 'refs/remotes/origin/v[0-9]*' 2>/dev/null | grep -E '^origin/v[0-9]+([.][0-9]+)*$') main master; do
    [ "$r" = "origin/$here" ] && [ "$here" != main ] && [ "$here" != master ] && continue
    [ "$r" = "$here" ] && continue
    git rev-parse -q --verify "$r^{commit}" >/dev/null 2>&1 && bases="$bases $r"
  done
  for r in ${GATE_BASE:-$bases}; do
    git rev-parse -q --verify "$r^{commit}" >/dev/null 2>&1 || continue
    m=$(git merge-base HEAD "$r" 2>/dev/null) || continue
    n=$(git rev-list --count "$m..HEAD" 2>/dev/null) || continue
    if [ -z "$best" ] || [ "$n" -lt "$best" ]; then best=$n; mb=$m; fi
  done
fi
if [ "$MODE" = ci ] && [ -z "$mb" ]; then echo "gate: no base ref found (GATE_BASE='${GATE_BASE:-}') - cannot tell what this PR changed" >&2; exit 1; fi

touched=""; logged=""
if [ -n "$mb" ]; then
  touched=$(git diff --name-only "$mb" -- handoffs 2>/dev/null; git ls-files --others --exclude-standard -- handoffs 2>/dev/null)
  logged=$(git diff -U0 "$mb" -- handoffs/LOG.md 2>/dev/null | sed -n 's/^+\([^+].*\)$/\1/p')
  for r in $bases; do [ -n "$logged" ] && logged=$(printf '%s\n' "$logged" | grep -vxF -f <(git show "$r:handoffs/LOG.md" 2>/dev/null)); done
fi
# what the gate judges in a handoff: its status, title and section 5
sig() { tr -d '\r' | awk 'NR==1&&/^---/{f=1;next} f&&/^---/{f=0;next} f{if(index($0,"status:")==1){sub(/[ \t]+#.*$/,"");gsub(/[ \t]/,"");print};next}
  !t&&/^# /{t=1;print} /^## *(§ *)?5([^0-9]|$)/{s=1;next} /^## /{s=0} s{print}' | cksum; }
judged() { local w r; w=$(sig < "$1"); for r in $bases; do git cat-file -e "$r:$1" 2>/dev/null && [ "$(git show "$r:$1" | sig)" = "$w" ] && return 0; done; return 1; }

front() { awk -v k="$2" 'NR==1&&/^---/{f=1;next} f&&/^---/{exit} f&&index($0,k":")==1{sub(/^[^:]*:[ \t]*/,"");sub(/[ \t]+#.*$/,"");gsub(/[\r"]/,"");sub(/[ \t]+$/,"");print;exit}' "$1"; }

# ---- evaluate
files=0; boxes=0; open=0; conv=0; waived=0; idle=0; past=0; runcheck=0; detail=""; notes=""
for f in handoffs/HANDOFF-*.md; do
  id=$(front "$f" task_id); st=$(front "$f" status); st=${st%% *}; ar=$(front "$f" archived); ar=${ar%% *}
  why=""
  if printf '%s\n' "$touched" | grep -qxF "$f"; then if judged "$f"; then why=past; else why=changed; fi; fi
  if [ "$why" != changed ] && [ -n "$id" ] && [ -n "$logged" ] && printf '%s\n' "$logged" | grep -qF -- "$id"; then why=logged; fi
  if [ "$why" != changed ] && [ "$why" != logged ] && [ "$st" = in_progress ] && [ "$ar" != true ]; then if judged "$f"; then why=past; else why=in_progress; fi; fi
  [ "$why" = past ] && { past=$((past+1)); continue; }
  [ -n "$why" ] || continue
  set -- $(awk -v P="$PRBOX" '/^## *(§ *)?5([^0-9]|$)/{s=1;next} /^## /{s=0}
    s&&/^[ \t]*[-*] \[ \]/{ if (tolower($0) ~ P) c++; else o++ }
    s&&/^[ \t]*[-*] \[[xX]\]/{d++} END{print o+0,d+0,c+0}' "$f")
  o=$1; d=$2; c=$3
  if [ "$st" = open ] && [ "$d" -eq 0 ]; then idle=$((idle+1)); continue; fi
  files=$((files+1)); boxes=$((boxes+o+d+c)); conv=$((conv+c))
  name=${id:-$(basename "$f" .md)}
  if [ "$st" = blocked ] || [ "$st" = superseded ] || grep -m1 '^# ' "$f" | grep -q 'PARTIAL:'; then
    waived=$((waived+o)); [ "$o" -gt 0 ] && notes="$notes $name leaves $o open as ${st:-PARTIAL};"
    continue
  fi
  runcheck=1
  if [ $((o+d+c)) -eq 0 ]; then
    open=$((open+1)); detail="$detail
  $f: section 5 has no boxes, so there is nothing to evaluate. Add binary criteria."
  elif [ "$o" -gt 0 ]; then
    open=$((open+o)); detail="$detail
  $f ($o open, $why):
$(awk -v P="$PRBOX" '/^## *(§ *)?5([^0-9]|$)/{s=1;next} /^## /{s=0} s&&/^[ \t]*[-*] \[ \]/&&tolower($0)!~P{print "    " $0}' "$f" | cut -c1-200 | head -n 12)"
  fi
  if [ "$st" = done ] && [ -f handoffs/LOG.md ] && [ -n "$id" ] && ! grep -qF -- "$id" handoffs/LOG.md && ! grep -q '^LOG-LINE:' "$f"; then
    notes="$notes $name is done but LOG.md has no line for it;"
  fi
done

tally="evaluated $boxes boxes in $files handoffs, $open open"
[ "$conv" -gt 0 ] && tally="$tally, $conv left for the PR step"
[ "$waived" -gt 0 ] && tally="$tally, $waived waived"
[ "$idle" -gt 0 ] && tally="$tally, $idle handoffs not started"
[ "$past" -gt 0 ] && tally="$tally, $past left out (judged on a base branch)"
[ -n "$notes" ] && tally="$tally |$notes"

if [ "$files" -eq 0 ]; then
  [ "$MODE" = ci ] && echo "::warning::gate: this PR carries no worked handoff"
  pass "gate: $tally - no active handoff on this branch"
fi

# ---- scripts/check.sh, once the boxes are closed (skipped when this exact tree already passed)
tmp="${TMPDIR:-/tmp}"; sid=$(json_str session_id | tr -cd 'A-Za-z0-9_-'); sid=${sid:-nosession}
if [ "$open" -eq 0 ] && [ "$runcheck" -eq 1 ]; then
  if [ -f scripts/check.sh ]; then
    tree=$( { git rev-parse HEAD; git status --porcelain; git diff HEAD; } 2>/dev/null | cksum | tr ' ' '-')
    ok="$tmp/aqua-gate-$sid.ok"
    if [ "$MODE" = hook ] && [ "$(cat "$ok" 2>/dev/null)" = "$tree" ]; then tally="$tally, check.sh already passed on this tree"
    else
      out=$(bash scripts/check.sh </dev/null 2>&1); rc=$?
      if [ "$rc" -eq 0 ]; then tally="$tally, check.sh passed"; [ "$MODE" = hook ] && printf '%s' "$tree" > "$ok"
      else open=1; tally="$tally, check.sh FAILED (exit $rc)"; detail="$detail
  scripts/check.sh exit $rc, last lines:
$(printf '%s\n' "$out" | tail -n 25 | cut -c1-240 | sed 's/^/    /')"; fi
    fi
  else tally="$tally, no scripts/check.sh in this repo"; fi
fi

if [ "$open" -eq 0 ]; then rm -f "$tmp/aqua-gate-$sid.tries"; pass "gate: $tally" show; fi

if [ "$MODE" = ci ]; then echo "gate: FAIL - $tally$detail" >&2; exit 1; fi

# ---- three tries per turn
t="$tmp/aqua-gate-$sid.tries"; n=0
printf '%s' "$IN" | grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true' && n=$(cat "$t" 2>/dev/null || echo 0)
case "$n" in ''|*[!0-9]*) n=0;; esac
n=$((n+1)); printf '%s' "$n" > "$t"
if [ "$n" -gt "$CAP" ]; then
  rm -f "$t"; pass "gate: NOT CONVERGING after $CAP tries - $tally. This goes to the operator; the work is not done." show
fi
echo "gate: blocked, try $n of $CAP - $tally"
echo "gate: try $n of $CAP - $tally$detail
Close these with evidence, or say why they cannot close: status: blocked with the exact error, or PARTIAL: in the title. Do not edit a criterion to make it pass." >&2
exit 2
