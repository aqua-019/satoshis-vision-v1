---
handoff: v2
project: XMRIRISH
task_id: XMRIRISH-20261128-M13
branch: claude/gifted-volta-xfva8q
status: done
archived: false
written_by: cowork
owner: claude-code
---

# HANDOFF — p5·M13 "V5's notes trim and the CI runner pin"

Written by L2 (Cowork) under the AquaStack V5 authoring contract against `main` = `0f58e2c1`
(the merge of pull request 213), released 2026-11-28. No handoff on `main` read `status: open`,
so the prompt was the task; the lead created this file at the write-back from the prompt's text.

## 1 · GOAL
After this pull request, `CLAUDE.md` holds project memory, one Session Notes entry (the newest,
dated 2026-09-03) and the AQUA stack block. The 44 older entries, 505,260 bytes, live byte for
byte in `docs/SESSION-NOTES-ARCHIVE.md`. A session on this repo then loads 113,307 bytes of
`CLAUDE.md`, not 618,567. Two finished handoffs stop reading `in_progress`. Both CI jobs run on
`ubuntu-24.04`, so the "hardening gates" job can install Chromium again. No rule, no app
behaviour and no gate's code changes; the release label moves to this pull request's number.

## 2 · CONTEXT
- Claude Code loads `CLAUDE.md` in full at launch, into the lead and into every V5 seat. The
  stack block's "Records on exit" rule caps inline Session Notes entries at one and names the
  archive path. This handoff applies that rule to the 45 entries already in the file.
- That rule says to splice on the `AQUA-STACK-VERSION` marker. In this file the
  `# Per-repo CLAUDE.md` heading sits two lines above the marker (heading at line 6924, marker at
  6926). The AQUA-stack session ruled on 2026-11-22 that nothing from the heading down moves, and
  its pin `653b1563` is measured from the heading. Split on the heading.
- Map of `CLAUDE.md` on `0f58e2c1`:

| Lines | Bytes | What | First line, quoted |
|---|---|---|---|
| 1 to 892 | 77,583 | Project memory | `# CLAUDE.md — Project Memory for Claude Code` |
| 893 to 894 | 18 | The section heading and a blank line | `## Session Notes` |
| 895 to 1070 | 15,344 | The newest entry; line 1070 is blank. **Stays** | `- **2026-09-03**: p4·M11` |
| 1071 to 6923 | 505,260 | 44 older entries. **Moves** | `- **2026-09-02**: p4·M10` |
| 6924 to 7047 | 20,362 | The AQUA stack block. **Stays** | `# Per-repo CLAUDE.md — AQUA Stack L3: Orchestrator + Worker Roster` |

- sha256 of lines 1071 to 6923 begins `4e904f221e4ee1a2`.
- An entry starts with `- **20` at column 1. There are 45 such lines between the two headings;
  three more sit above the section, in the Key Decisions Log (lines 465, 523, 530), so every count
  is scoped between `## Session Notes` and the stack heading.
- No gate opens `CLAUDE.md`. (The prompt also said "no gate walks `docs/`" — CORRECTED in §7: one
  does, and the archive passes it.)
- `CLAUDE.md` holds no import: `grep -cE '(^|[[:space:]])@[A-Za-z0-9_./-]+\.md' CLAUDE.md` prints 0.
- Two handoffs read `in_progress` although `handoffs/LOG.md` records both done; v1 front matter,
  `status:` on line 6, no `archived:` key:
  `handoffs/HANDOFF-XMRIRISH-20260816-40.md`, `handoffs/HANDOFF-XMRIRISH-20260818-M2.md`.
- `.github/workflows/ci.yml` names a runner on exactly two lines (62, job `build`; 235, job
  `verify`), both `    runs-on: ubuntu-latest`. `ubuntu-latest` now resolves to `ubuntu-26.04`,
  where the locked Playwright 1.60.0 refuses to install Chromium; main's last green run, 2026-09-08,
  was on `ubuntu-24.04`. A `pull_request` run uses the pull request's own workflow file, so this
  pull request's CI run is the test of the pin.
- `handoffs/LOG.md` was 275,729 bytes ending with a newline; its last line ended `.../pull/212`.
- `app/src/data/siteVersion.ts:99` read `export const SITE_PR = 212;`. `app/verify-releases.mjs`
  takes the max `github.com/aqua-019/satoshis-vision-v1/pull/N` in `handoffs/LOG.md` as `logMax`
  and requires `logMax <= SITE_PR <= logMax + 1`.

## 3 · SCOPE
IN:
- (a) Move the lines from the second Session Notes entry to the line before the stack heading
  into `docs/SESSION-NOTES-ARCHIVE.md`, under a five-line header.
- (b) In the two handoffs above: line 6 to `status: done`, and a new line 7, `archived: true`.
- (c) In `.github/workflows/ci.yml`: the two `runs-on: ubuntu-latest` lines to
  `runs-on: ubuntu-24.04`. Nothing else in the file.
- (d) The write-back: this file with §7 filled, one line appended to `handoffs/LOG.md`, and
  `SITE_PR` set to the predicted number.

Three commits, in this order: (a) with (b); then (c) alone; then (d).

OUT (non-goals): any byte of `CLAUDE.md` above the second entry or at or below the stack heading
(the stale counts stay); any rewording, trimming or re-ordering of a note; any pointer, stub or
summary added to `CLAUDE.md`; a Session Notes entry for this handoff; any Playwright or dependency
change, and any edit to `app/package.json` or the lockfile; any other line of `ci.yml`; anything
under `api/`, `.claude/`, `scripts/`, and `.mcp.json`, `vercel.json`, `docs/README.md`; under
`app/`, anything but `app/src/data/siteVersion.ts` line 99; any new gate file.

## 4 · CONSTRAINTS
- Lead only. No worker, director, Explore agent or team. The lead is its own re-judgment home.
- Shell only on `CLAUDE.md`, `docs/SESSION-NOTES-ARCHIVE.md` and `handoffs/LOG.md`: never opened
  with a read or edit tool and never printed, whole or by range.
- Mechanical only: no byte of a note is retyped. No import of the archive from `CLAUDE.md`.
- Models and effort come from the repo's agent files and settings; nothing sets
  `CLAUDE_CODE_EFFORT_LEVEL`. No chain work.
- Pull request last, number predicted (highest issue or pull-request number + 1). Commit nothing
  after it. Every at-word in the pull-request body and commit messages goes in backticks.
- Probes never touch the working tree: they run on copies under a scratch directory.
- One `npm` command at a time; stop own processes before finishing.

## 5 · DONE-CRITERIA  — the gate reads ONLY this section
`B` = `origin/main`; `S`, `L`, `E2` = lines in `B`'s `CLAUDE.md` of `## Session Notes`, the stack
heading, and the second entry after `S`; `S2`, `L2` = the two headings on the branch; `H` = 5.
▲ marks a check that fails on main; the others name the probe that fails them.

- [x] 1 ▲ `wc -c < CLAUDE.md` ≤ 120,000 (main 618,567). Predicate true at 0 and 120,000, false at 120,001 and at main's size.
- [x] 2 ▲ `grep -c '' CLAUDE.md` = `(E2 - 1)` + the line count of `B`'s stack block (main: 7,047 ≠ 1,194).
- [x] 3 ▲ `test -f docs/SESSION-NOTES-ARCHIVE.md` exits 0 (main: absent).
- [x] 4 ▲ `B`'s lines `E2..L-1` and the archive after its header have equal sha256, both beginning `4e904f221e4ee1a2`.
- [x] 5 Kept part unchanged: `cmp` of the first `E2-1` lines exits 0. Probe: one byte of line 1 changed → `cmp` exits 1.
- [x] 6 Stack block unchanged and its sha256 begins `653b1563`. Probe: last line deleted → `cmp` exits 1.
- [x] 7 Exactly one `^## Session Notes$` and one `^# Per-repo CLAUDE.md`, in that order. Probe: duplicated stack heading → count 2.
- [x] 8 ▲ Exactly one entry inline (main 45); predicate false at 0 and 2, true at 1. The archive holds 44.
- [x] 9 No import: the at-path grep prints 0. Probe: appended at-path line → prints 1.
- [x] 10 Branch `CLAUDE.md` + archive − header bytes = `B`'s `CLAUDE.md`. Probe: one archive line dropped → short by that line's bytes.
- [x] 11 ▲ In each of the two handoffs, line 6 begins `status: done` and line 7 is exactly `archived: true`.
- [x] 12 ▲ `runs-on: ubuntu-24.04` ×2, `ubuntu-latest` ×0, `git diff --numstat $B...HEAD -- .github/workflows/ci.yml` = `2 2`.
- [x] 13 `git diff --name-only $B...HEAD` lists exactly the eight paths. Probe: `app/package.json` touched in a scratch worktree → a ninth path.
- [x] 14 Fence clean for `api .claude scripts .mcp.json vercel.json`; one path under `.github`, one under `app`; `npm ci && npm run verify:static` exits 0.
- [x] 15 ▲ `SITE_PR = N` and the newest `/pull/` in `handoffs/LOG.md` is N (main: 212 in both); LOG gains exactly one line.
- [x] 16 `npm run build` then `node verify-bundle.mjs` exit 0; eager size reported.
- [ ] 17 ▲ CI on the pull request: "hardening gates" ran on `ubuntu-24.04`, its "Install Chromium" step succeeded, both jobs concluded. Read after the pull request opens; reported in the session's final message, not here (nothing is committed after the pull request).
- [x] 18 Check ledger: no check removed, none added; the one change to every check is the runner image.

## 6 · VERIFY COMMANDS

```bash
B=origin/main; H=5
S=$(git show $B:CLAUDE.md | grep -n '^## Session Notes$' | cut -d: -f1)
L=$(git show $B:CLAUDE.md | grep -n '^# Per-repo CLAUDE.md' | cut -d: -f1)
E2=$(git show $B:CLAUDE.md | awk -v s="$S" -v l="$L" 'NR>s && NR<l && /^- \*\*20[0-9][0-9]-[0-9][0-9]-[0-9][0-9]/{n++; if(n==2){print NR; exit}}')
S2=$(grep -n '^## Session Notes$' CLAUDE.md | cut -d: -f1)
L2=$(grep -n '^# Per-repo CLAUDE.md' CLAUDE.md | cut -d: -f1)
echo "S=$S L=$L E2=$E2 S2=$S2 L2=$L2"
wc -c < CLAUDE.md; git show $B:CLAUDE.md | wc -c                                            # 1
grep -c '' CLAUDE.md; echo $(( (E2-1) + $(git show $B:CLAUDE.md | tail -n +$L | grep -c '') ))   # 2
test -f docs/SESSION-NOTES-ARCHIVE.md && echo archive-present                                # 3
git show $B:CLAUDE.md | sed -n "${E2},$((L-1))p" | sha256sum                                 # 4
tail -n +$((H+1)) docs/SESSION-NOTES-ARCHIVE.md | sha256sum                                  # 4
cmp <(git show $B:CLAUDE.md | head -n $((E2-1))) <(head -n $((E2-1)) CLAUDE.md) && echo kept-identical   # 5
cmp <(git show $B:CLAUDE.md | tail -n +$L) <(tail -n +$L2 CLAUDE.md) && echo stack-identical             # 6
tail -n +$L2 CLAUDE.md | sha256sum                                                           # 6
grep -c '^## Session Notes$' CLAUDE.md; grep -c '^# Per-repo CLAUDE.md' CLAUDE.md            # 7
awk -v s="$S2" -v l="$L2" 'NR>s && NR<l && /^- \*\*20/{c++} END{print c+0}' CLAUDE.md        # 8
grep -c '^- \*\*20' docs/SESSION-NOTES-ARCHIVE.md                                            # 8
grep -cE '(^|[[:space:]])@[A-Za-z0-9_./-]+\.md' CLAUDE.md                                    # 9
A=$(wc -c < CLAUDE.md); R=$(wc -c < docs/SESSION-NOTES-ARCHIVE.md)
HB=$(head -n $H docs/SESSION-NOTES-ARCHIVE.md | wc -c); M=$(git show $B:CLAUDE.md | wc -c)
echo "$A + $R - $HB = $((A+R-HB)) against $M"                                                # 10
for f in handoffs/HANDOFF-XMRIRISH-20260816-40.md handoffs/HANDOFF-XMRIRISH-20260818-M2.md; do
  sed -n '6p;7p' "$f"                                                                        # 11
done
grep -c '^    runs-on: ubuntu-24.04$' .github/workflows/ci.yml                               # 12
grep -c 'ubuntu-latest' .github/workflows/ci.yml                                             # 12
git diff --numstat $B...HEAD -- .github/workflows/ci.yml                                     # 12
git diff --name-only $B...HEAD                                                               # 13
git diff --quiet $B...HEAD -- api .claude scripts .mcp.json vercel.json && echo fence-clean  # 14
git diff --name-only $B...HEAD -- .github; git diff --name-only $B...HEAD -- app             # 14
(cd app && npm ci && npm run verify:static)                                                  # 14
```

## 7 · REPORT  — claude code fills this on exit, completely
status: done (criteria 1-16 and 18 pass on the branch; 17 is read after the pull request opens and reported in the final message)
archived-closed:
pr: https://github.com/aqua-019/satoshis-vision-v1/pull/214 (predicted; see below)
commits: `f8c379f` chore(notes): move 44 older Session Notes entries to docs/SESSION-NOTES-ARCHIVE.md · `eeecd3b` ci: pin both jobs to ubuntu-24.04 · the write-back commit carrying this file
deps added: none
deviations from spec: none in the changes. One addition beyond the brief: `verify-future.mjs` (an e2e gate) was run locally because it is the one gate that walks `docs/` — see assumption A1.
scope sweep: eight paths, each inside §3 IN — `CLAUDE.md` (a), `docs/SESSION-NOTES-ARCHIVE.md` (a), `handoffs/HANDOFF-XMRIRISH-20260816-40.md` (b), `handoffs/HANDOFF-XMRIRISH-20260818-M2.md` (b), `.github/workflows/ci.yml` (c), this file (d), `handoffs/LOG.md` (d), `app/src/data/siteVersion.ts` (d, line 99 only). No drift.
notes for ARCHITECTURE.md patch: none (no ARCHITECTURE.md in this repo; nothing structural changed).
open questions: none blocking. Deferred item D1 below.

**Measured on the branch** (dry-run figures reproduced exactly): `S=893 L=6924 E2=1071 S2=893 L2=1071`;
`CLAUDE.md` 113,307 B in 1,194 lines (main 618,567 B / 7,047 lines); both check-4 hashes begin
`4e904f221e4ee1a2`; kept part and stack identical, stack sha256 `653b1563afd31b95`; headings 1 and 1;
1 entry inline (main 45), 44 archived; imports 0; 113,307 + 505,463 − 203 = 618,567 against 618,567;
handoff lines `status: done…` / `archived: true` ×2; `runs-on: ubuntu-24.04` on lines 62 and 235.

**Fail-side probes, all on scratch copies, all failed as they must:** C1 predicate 0→true,
120,000→true, 120,001→false, main→false · C5 `cmp` exit 1 · C6 `cmp` exit 1 · C7 count 2 ·
C8 predicate false at 0 and 2, true at 1 · C9 count 1 · C10 short by 95 B = the dropped line's 95 B ·
C13/C14 probe in a scratch worktree (result in the session's final message if it differs from the
expectation: a ninth path and a second `app/` path).

**Gates run:** `npm ci` exit 0 · `npm run verify:static` exit 0, zero ❌, verify-releases reads
`SITE_PR #214` against `logMax #214` · `npm run build` exit 0 · `node verify-bundle.mjs` **33 passed,
0 failed**. Eager size, measured against a build of `origin/main` in an isolated worktree: entry
chunk **103,211 B raw on both trees**, total JS 1,326,608 B on both, 79 chunks on both,
`eagerJsRaw` 259.89 KB on both; entry gzip 35,944 → 35,938 (−6 B, compressibility only — three
digits change value at identical length). `verify-future.mjs` **158 passed, 0 failed, exit 0** with
the archive in the tree (§15 "no MoneroSpace lineage claim anywhere in the tree (found 0)").

- Spawn mode: **flat, lead only.** No Agent, Explore, director or team call was made. The lead was
  its own re-judgment home and re-judged criteria 1-16 and 18 against the §6 commands itself.
- MODEL: `claude-opus-5-5` configured and last served (read from the session's own record); effort
  `xhigh`, from `.claude/settings.json` — the session was not started through `aqua-lead.sh`, so it
  ran at xhigh, not max.
- Pull-request tool: GitHub MCP server `github`. Highest number read with `list_pull_requests`
  (state all, sort created desc → #213, merged 2026-11-28 16:35:22Z) and `list_issues` (0 issues
  exist). Opened with `create_pull_request`.
- N: **predicted 214** (213 + 1). The number the pull request got is reported in the final message;
  if it differs it reads `PREDICTED 214, GOT M`.
- Check ledger: main 2 CI jobs / 91 gate files − 0 RETIRED + 0 new = branch 2 CI jobs / 91 gate
  files. The one thing changed for every check: the runner both jobs use, from `ubuntu-latest`
  (now `ubuntu-26.04`, where no browser gate can launch) to `ubuntu-24.04` (the image of main's last
  green run).
- Assumptions, each ruled:
  - A1 — the brief's "no gate walks `docs/`": **CORRECTED.** `app/verify-future.mjs:127` builds
    `TREE` by walking the repo root over `.ts .tsx .js .mjs .css .json .md .html` (skipping only
    `node_modules .git dist .vercel`), and §15 and §18 sweep it — so the archive is inside that
    gate's corpus. Harmless here because the bytes already passed inside `CLAUDE.md`; measured:
    158/0 with the archive present. It does mean a future edit to the archive is gated like any
    other `.md` in the tree, including §15's lineage embargo.
  - A2 — `project: XMRIRISH` in this file's front matter, where the template's enum and every prior
    handoff say `XMR.IRISH`: **ACCEPTED** as the prompt's explicit front matter. Noted for L2.
  - A3 — `HANDOFF-XMRIRISH-20260816-40.md` line 6 keeps its trailing comment
    (`status: done        # open -> in_progress -> done | blocked`): **ACCEPTED**; the criterion is
    "begins `status: done`" and the prompt's `sed` keeps the comment by design.
  - A4 — N from the highest number across issues and pull requests: **ACCEPTED**; the issue list is
    empty, so the highest is PR #213.
  - A5 — local browser gates need a path shim: **DEFERRED** (D1 below). Not this handoff's scope.
- Gate defects that got past the gate: **0.** Test-tooling defects caught before it: **1** — the
  `findChrome()` shim (A5/D1), which on this sandbox image returns nothing and lets Playwright fall
  back to a browser build that is not installed; worked around with a scratch
  `PLAYWRIGHT_BROWSERS_PATH` symlink, no tree change, no `playwright install`.
- `/context` figure: not runnable from inside this session. Byte figure instead: `CLAUDE.md`
  618,567 → 113,307 B loaded at launch (−505,260 B, −81.7%).

## 8 · LOOP FEEDBACK  — the ledger, and L2's answer to it

- 2026-11-28 · INFERRED (A1): the brief said no gate walks `docs/`; `verify-future.mjs` walks every
  `.md` from the repo root (§15, §18). The archive passes (158/0). Future archive edits are gated.
- 2026-11-28 · INFERRED (A2): `project:` field — the prompt gave `XMRIRISH`, the template enum and
  all prior handoffs use `XMR.IRISH`. Pick one in a FOLD.
- 2026-11-28 · DEFERRED (D1): **30** gate files carry a `findChrome()` shim that globs
  `chromium-*/chrome-linux/chrome`; this sandbox image ships `chromium-1243/chrome-linux64/chrome`,
  so every browser gate falls back to Playwright 1.60.0's expected `chromium_headless_shell-1223`,
  which is not installed, and crashes at launch locally. CI is unaffected (it installs its own
  browser). Candidate for a small tooling handoff: also try `chrome-linux64/chrome`.
- 2026-11-28 · NOTE: this session ran at effort `xhigh` (repo settings), not `max` — it was not
  launched through `scripts/aqua-lead.sh`.
- Gate rounds: 1 round, 0 findings. No QUESTION, no SPEC-WAS-AMBIGUOUS.
