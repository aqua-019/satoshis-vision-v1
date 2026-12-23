---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-<YYYYMMDD>-<nn>
branch: <feat/short-name>
base: main              # main | v7: the branch this is cut from and its PR goes into
status: open            # open -> in_progress -> done | blocked | superseded
archived: false         # true only to retire a handoff that will not be finished; a done one stays false
mode: normal            # normal | chaos (chaos: fill the block below, else delete it)
outcome: "<one sentence a user would notice>"
rows: [S-01, S-02, S-03]
invariants: [I-01]
row_budget: 3           # rows one session may take; the rest stay UNRUN
target: local           # where rows are broken: local | preview. Not production
approvals: standard     # a run may add items to "asks first"; it cannot remove any
effort: {}              # per-seat hints, only to lower a seat, e.g. {ui-builder: high}
written_by: cowork
owner: claude-code
---

# HANDOFF — <one-line task name>

## 1 · GOAL
What exists when this is done that does not exist now, and why it matters. Chaos: the outcome above.

## 2 · CONTEXT
- ARCHITECTURE.md sections: <refs>
- Relevant files: <paths>
- Findings from L2: <links / notes>

## 3 · SCOPE
IN: <what this covers>
OUT: <what it leaves alone>
CITES: <I-, R- and S- ids to read before starting>
PINS: <old values that must stay, grepped in tests>

## 4 · CONSTRAINTS
- Stack: <per project>
- Design: <the project's own system; AQUA default is dark glassmorphism, indigofera structural, Monero orange on XMR accents only, JetBrains Mono, SVG icons, zero emoji>
- New dependencies go in §7. Do not touch: <paths>

## 5 · DONE-CRITERIA — the gate counts the boxes in this section
Binary, checkable by a command or a visible artifact. Name the failing side: what this looks like when broken.

- [ ] `<test command>` exits 0
- [ ] `<build command>` exits 0
- [ ] <acceptance 1; fails when: ...>
- [ ] <acceptance 2; fails when: ...>
- [ ] verify skill run on the changed route, steps listed in §7
- [ ] re-judged in a fresh context, reviewer named in §7
- [ ] (chaos) every cited row has a status in §7, and the title starts with PARTIAL: unless all are EXECUTED
- [ ] §7 filled, LOG.md line added (base other than `main`: `LOG-LINE:` in §7 instead), branch pushed
- [ ] PR opened with Known limits in its text: last, or as a draft before the stamp commit when a commit carries its number

## 6 · VERIFY COMMANDS
```
<test command>
<build command>
```

## 7 · REPORT (L3 to L2. The lead writes it: LOOP LOG lines as they happen, the rest once at the end)
STATUS:            <!-- DONE | DONE-WITH-ASSUMPTIONS | PARTIAL | BLOCKED; final returns only -->
MODEL:             <!-- per seat: dispatched model + the MODEL line of its return; fallbacks used and why -->
EFFORT:            <!-- per seat, as dispatched; for the lead, what `printenv CLAUDE_EFFORT` prints -->
GATE-TALLY:        <!-- evaluated N boxes, K open; tries t of 3 -->
REVIEW:            <!-- reviewer; fresh context yes/no; rounds; Important n; Nits n (five at most); not reproduced n, with what was tried -->
SCENARIO-STATUS:   <!-- one line per cited row -->
LOOP LOG:          <!-- chaos: row · round · fingerprint · before -> after · menu (rec, UNDO/ASK) · chosen · result · elapsed -->
DECISIONS:         <!-- one per WAITING row or blocked action: what was measured, options with cost and undo, recommendation, what a no means -->
LOG-LINE:          <!-- only when base is not main: the LOG.md line for the release PR to add -->
LEDGER-LINE:       <!-- proposed I-, D-, O- lines for L2 -->
INFERRED:          <!-- n of m corrected; deferred assumptions with reasons -->
SCOPE SWEEP:       <!-- touched paths against §3 IN; deps added; deviations -->
DISCLOSED:         <!-- mistakes undone, check or test files touched, workarounds, anything left out; or "none". What matters for the merge also goes in the PR's Known limits -->
PR:                <!-- opened last, after the write-back push; or as a draft before the stamp commit -->

Disclosures, WAITING rows, NOT CONVERGING and OUT-OF-DEPTH are not failures and do not count against a run.

## 8 · FEEDBACK (L2 to L3. L2 writes it after the PR, one block per round; L3 reads it first)
<!--
L2 RESOLUTION · round r
VERIFY:   checked by L2 itself: PR diff and files, Code Review comments, gate tally, preview build,
          ledger changed by additions only, SCENARIOS stamps match §7 -> MATCHES §7 | DIVERGES: where
FINDINGS: dated, file:line, severity
ANSWERS:  one per DECISIONS entry and NOT CONVERGING row: what Aqua ruled, with every limit that came with it and the date, and the row's next status. No quotes from a chat, because the repo may be public
FOLDS:    1 ledger R- line (default) -> 2 SCENARIOS row or field -> 3 the seat's agent file (next stack build)
          -> 4 CLAUDE.md (stack-wide hard limit only, by stack build, after it holds in a second repo)
NEXT:     handoff status, rows re-queued. Three rounds per issue, then it goes to Aqua
-->
