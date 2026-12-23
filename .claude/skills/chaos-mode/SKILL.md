---
name: chaos-mode
description: Run a handoff whose front-matter says mode chaos. Cycles SCENARIOS.md rows one at a time (break, read, menu, fix, re-run, stamp) until each passes, waits on Aqua, or stops converging. Use only for a chaos handoff or when Aqua asks for a chaos run.
---

# Chaos mode

The goal is the handoff's `outcome`, a thing a user would notice, not a task list. You harden the branch by breaking it on purpose, one scenario row at a time. The invariants and the approval split are fixed before the first run, so the loop can move without asking about everything.

## Before the first row

Read the cited rows in `handoffs/SCENARIOS.md` and the cited `I-` lines in `handoffs/PLANNING-LEDGER.md`. If a row has an empty field, it is not released: say so in §7 and skip it. Check that the row fails on main or on its named probe; a row that already passes tells you nothing, so report it instead of running it.

## The row cycle

1. **Pick** the next UNRUN row in the listed order, or one that §8 ANSWERS sent back with a chosen option.
2. **Break** it the way its `break:` field says, on its `target`: local, or the branch's preview. Production is not a target.
3. **Read** the evidence: test output, preview runtime errors and logs, and the row's numbers at the start, the threshold and the end of its range.
4. **Menu**: two or three fixes with one recommended. Tag each UNDO (the branch can take it back) or ASK (on the asks-first list). When the evidence cannot explain the failure, the first option is to add the missing measurement.
5. **Fix**: apply an UNDO fix now and re-run without waiting. Park an ASK fix: stamp the row WAITING, write its DECISIONS entry, go to the next row.
6. **Re-judge** payment, RPC and security fixes with `director-quality` every time. Other fixes wait for the one branch review at the end.
7. **Re-run** the same stress on the same target.
8. **Stamp**: EXECUTED when it failed before and passes now, both runs shown. Otherwise ROUND n OF 3 and back to step 3. After round 3, NOT CONVERGING.

## Three ways a row leaves the loop

- It passes: EXECUTED, next row.
- The fix can be undone on the branch: it runs, and the row is re-run.
- Anything else goes to Aqua: an asks-first change (WAITING), a blocked action (reported, not attempted), or three rounds without converging. Aqua's answer sets it RULED or sends it back with an option.

Asks first: schema or stored-data layout, domains and DNS, production env vars, anything that costs money (paid API calls and heavy load on a preview included), major dependency bumps, payment state or wallet-RPC config. The handoff may add to this list.

## Log as you go

One LOOP LOG line in §7 per iteration, written when it happens and committed with the fix, so a session that dies leaves its record on the branch:

`S-07 · r2/3 · fp I-04/timeout/api/mempool · p95 4.8s -> 1.1s · menu A cache (rec, UNDO) · B batch (UNDO) · C switch provider (ASK) · chose A · EXECUTED · 00:41`

The fingerprint is `invariant / symptom / file or route`. When one shows up on a second row, sweep the area around it for the same cause and log the sweep.

DECISIONS, one per WAITING row: what was measured, the menu with cost and undo per option, your recommendation, and what happens if the answer is no.

## Talking to Aqua

- Asked for status, answer from the last log line without stopping the run.
- An answer to a WAITING row in chat counts: record it in DECISIONS as `DECIDED-IN-SESSION:` with what was decided, every limit that came with it, "Aqua" and the date, then go on. Put it in your own words and leave out quotes from the chat, because the repo may be public. A message can approve an asks-first item; it cannot unlock a blocked one.
- One WAITING row does not stop the run. Stop early only when every row left waits on the same answer.

## Limits

Take `row_budget` rows, then stop; the rest stay UNRUN. Run flat, with at most three writing workers. Name and measure each expensive operation you touch (RPC, provider calls, queries, bundle chunks) so the next row starts with evidence.

At the end every cited row has a status in SCENARIO-STATUS, docs-scribe copies them into SCENARIOS.md (on a base other than `main` they stay in §7), and the title starts with `PARTIAL:` unless all are EXECUTED. LOG.md: `task_id · outcome · PR · EXECUTED k/n · WAITING w · NOT CONVERGING x`.
