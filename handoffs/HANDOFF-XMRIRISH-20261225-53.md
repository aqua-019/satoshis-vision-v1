---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-53
branch: claude/eager-hamilton-dxrri4
base: main
status: in_progress
archived: false
mode: normal
outcome: "The site's server checks the facts file by the same rules again as the repository that writes it: plain text only, no list that shrinks away, and one word on the fork's date in every place."
written_by: cowork
owner: claude-code
---

# HANDOFF — the server follows the new rules of the facts file

Base: `origin/main` at `0bf9508` (`0bf9508099ae1f23f0d9c083608af41dda757828`, the #280 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-53.md` first.

One writing worker is enough. Server code only, no page changes. Two other sessions work on `v7` at the same time.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge.

## 1 · GOAL

- **Both checks say the same again.** What the daily check may not write, the site does not take.
- **Good files go on passing,** the one that is stored now among them.

## 2 · CONTEXT

`api/_updates-core.js` holds the rules of `scripts/check-core.mjs` in the public repository `aqua-019/irishupdates`, copied by hand. The rules there got stricter on 26 Dec (UTC), and Aqua ruled that the site follows with a handoff of its own before V7 goes live. Until then nothing is wrong: the check there is the stricter one.

- **The new rules** are at commit `0eac173dc1d005e9585b2ac1f1fdbbbd5e0d8d5c`, on `main` there. The check at `1a90aaf4d6e9bc36b6962198faee1d32474e4f5f`, on `next` there, is the same, and the file there has the four keys that may be missing. Both files pass. `SHAPE`, the hosts and the accounts are those of `ec2f698`.
- **What is new:**
  - text: `RE.bad` covers more characters, and `RE.strange`, `RE.long`, `RE.site` with `RE.file` are new;
  - beside the last good file: no list may lose more than half of its records at once, the points of each change and the lists of each protocol among them, and the rail may not lose its next fork. What goes by itself is left out: `messages`, `meetings`, `targets`, `funding` and the events of `repos`;
  - names: nothing in `compare`, `curves`, `drawings`, `curveText.names` or in a list of a protocol may be there twice by name. Names are compared in small letters and by `NFKC`, those of `people`, `repos`, `ready` and `phases` too;
  - the fork: its source is a dated page of `www.getmonero.org` or a release of `monero-project/monero`. While no date is set, the label, the next fork of the rail and the `when` of `fcmp`, `seraphis`, `jamtis` and `carrot` begin with `no date set`. Once one is set, the label, the rail and `fcmp` do not say so. A fork is named like `v17` or `Later`.
- **One point of the card `seeds` is gone from the facts,** as Aqua ruled on 25 Dec. The two fixtures still have it.
- **L2 tried it on a copy.** On 9,000 damaged files both checks found the same number of problems each time. A good file is checked in 5 ms. Of the 19 gates in `api/_tests/` only `verify-upgrade.mjs` turned red, in 13 of its 116 rows: one is the hash of the tables, and in the others the case now breaks a second rule.

## 3 · SCOPE

**IN**

**A. The rules.** `api/_updates-core.js` gets the rules of `0eac173`, and its header and the note in `verify-upgrade.mjs` name that commit. A problem still says where it is and which rule it breaks, never what the file has there.

**B. The tests.**

1. In both fixtures the point about a web wallet, of 12 December, goes from `changes`, and nothing else. They keep their names, and the note on them says so. Nothing of that point stays in the tree outside `handoffs/`.
2. The 13 rows get a case that breaks one rule only, or the problems that it has now. Section 7 lists each with its old and new text.
3. The cases of section 5 are added.

**OUT:** any page · the job, the address and what they answer · the other repository · the wording of the facts.

**CITES:** I-01, I-05, I-06, I-11, R-01, R-02, R-03, R-04, R-07, R-10, R-13, R-14.

**PINS:** the file that is stored now goes on being given · every address gives the bytes it gives today · no code is loaded from the other repository, only data.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.**

- One planted fault for each new assertion.
- One round of review. What is Low after it goes into `NOTES:`.
- Section 7 fits on one screen and a half.

**For this change.**

- What a review says about the rules that both repositories share goes to Aqua directly, not into the pull request.
- No real store, GitHub or feed in a test.
- A page's size limit that the stamp alone crosses may be raised by 250 bytes. Name it.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] The files of `0eac173` and `1a90aaf` pass, each by itself and each after the other fixture's file. The file that production has in its store when the draft is opened passes too, read through `src=upgrade`.
- [ ] After a good file each of these is refused: `decisions`, `people` or `activation` with a third of its records, one change with one point left, one protocol without its `figures`, `parts` or `tiers`, a rail without a next fork. Fails when: one of the lists is not looked at.
- [ ] After a good file each of these passes: a decision fewer, two points of a change fewer, no meetings, a third of the targets, one entry of `funding`.
- [ ] While no date is set, a file is refused when the label, the next fork or the `when` of one of the four names a month. With a date set, one that still says `no date set` in the label, the rail or `fcmp` is refused, and so is one whose source is neither a release nor a dated page. One that has the date everywhere, from either, passes.
- [ ] `Version 0.19.0.0-beta.3.1`, `getmonero.org`, `hardforks.cpp`, `37 µs`, `Müller` and `e.g.` pass in a text. A website that is not on the list, a word of 60 characters, a letter that is not Latin and a no-break space do not.
- [ ] One name twice is refused in `compare`, `curves`, `drawings`, `curveText.names`, `people` and in each list of a protocol, also when only capitals differ.
- [ ] On the same inputs the check here and the one at `0eac173` find the same number of problems with no exception, compared once by the session and not in CI, with files that went through `JSON.parse`. Fails when: a pattern, a list of names or a limit differs.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [ ] Re-judged in a fresh context by `director-quality`: a good file that would be refused, and a difference between the two checks. No finding of Medium or higher is left.
- [ ] On the preview `src=upgrade` answers with a 200 and `live`.
- [ ] Section 7 is filled, the LOG line is in and CI is green on the last commit of the pull request into `main`, opened as a draft before the stamp commit, with Known limits in its text.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
```

The browser gates are left to CI.

## 7 · REPORT

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
NOTES:

Also give: the base commit · each new assertion with the probe that failed it · each edited one with its old and new text.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -50 (#280)

- **VERIFY.** Live since 26 Dec (UTC) as `0bf9508`, and MATCHES its section 7. L2 ran the 19 gates again and compared the two checks on 30,000 copies. The preview gave the same bytes as production at six addresses, and three pages were the same but for the version. After the merge ten pages answer, the recorder missed no minute and Vercel shows no error.
- **ANSWERS to its notes.** The proposal for the shared rules is in at `0eac173`, with some rules more. The file with the four keys goes to `main` there on top of the newest daily one, once `v7` has the rules of #280; -48 and -51 bring them in. The rules were tried on the stored file first: one of its points broke them, the one that Aqua has taken out. From the next hourly run on the store has the file of `0eac173`, which passes. The two Low notes on `api/cron/upgrade.js` stay as they are: the file names seven repositories, and pull requests of one.
- **FOLDS.** None.
- **NEXT** on `main`: open.
