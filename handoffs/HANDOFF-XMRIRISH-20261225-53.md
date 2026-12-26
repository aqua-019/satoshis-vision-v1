---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-53
branch: claude/eager-hamilton-dxrri4
base: main
status: done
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

- [x] The files of `0eac173` and `1a90aaf` pass, each by itself and each after the other fixture's file. The file that production has in its store when the draft is opened passes too, read through `src=upgrade`.
- [x] After a good file each of these is refused: `decisions`, `people` or `activation` with a third of its records, one change with one point left, one protocol without its `figures`, `parts` or `tiers`, a rail without a next fork. Fails when: one of the lists is not looked at.
- [x] After a good file each of these passes: a decision fewer, two points of a change fewer, no meetings, a third of the targets, one entry of `funding`.
- [x] While no date is set, a file is refused when the label, the next fork or the `when` of one of the four names a month. With a date set, one that still says `no date set` in the label, the rail or `fcmp` is refused, and so is one whose source is neither a release nor a dated page. One that has the date everywhere, from either, passes.
- [x] `Version 0.19.0.0-beta.3.1`, `getmonero.org`, `hardforks.cpp`, `37 µs`, `Müller` and `e.g.` pass in a text. A website that is not on the list, a word of 60 characters, a letter that is not Latin and a no-break space do not.
- [x] One name twice is refused in `compare`, `curves`, `drawings`, `curveText.names`, `people` and in each list of a protocol, also when only capitals differ.
- [x] On the same inputs the check here and the one at `0eac173` find the same number of problems with no exception, compared once by the session and not in CI, with files that went through `JSON.parse`. Fails when: a pattern, a list of names or a limit differs.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [x] Re-judged in a fresh context by `director-quality`: a good file that would be refused, and a difference between the two checks. No finding of Medium or higher is left.
- [x] On the preview `src=upgrade` answers with a 200 and `live`.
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

STATUS: DONE, but for the last box: it asks for a green CI on the commit that holds this report. The pull request carries that result.
MODEL: the lead for the code and the tests, `backend-api`, `chain-integrator` and `test-engineer` as readers, `director-quality` as the judge, each on the model pinned for its seat in CLAUDE.md's lineup. No fallback.
EFFORT: the four seats as pinned, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 11 boxes, 1 open, the last one.
REVIEW: `director-quality` · fresh context yes · 1 round, FAIL on 7 Medium in the gate, PASS on a second look at the fixed lines · no difference between the two checks, and nothing of Medium or higher in the rules, the job or the address · not reproduced 0, dismissed 1
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1 · Medium · `api/_tests/verify-upgrade.mjs` · the rules were right, but 117 of the reviewers' planted faults turned nothing red. FIXED in the second commit. The second look found two Low, FIXED in the third with the lines that the judge had run itself.

*Base: `0bf9508099ae1f23f0d9c083608af41dda757828`, `origin/main` with #280.*

*The 12 new assertions,* all in `verify-upgrade.mjs`, 128 now and 116 before:

| New | Red when |
|---|---|
| a text may have what box 5 names, and words just inside the limits | names of files are not let through · `Getmonero.org` is not known |
| refused in a text: other websites, long words, other letters and spaces, signs that nobody sees | long words pass · `evil-github.com` or `login.getmonero.org` passes · a listed name ends the look |
| one name twice, in 23 lists, also in other capitals | `compare` is left out |
| a fork is named like `v17` or `Later`, and `V16` is `v16` | forks are compared as written |
| no date set: six places begin with that | `carrot` is left out · the next fork is always the second · "no date" is enough |
| a date set: three places say "no date" nowhere | only "no date set" is looked for · the first protocol is taken for `fcmp` |
| the date is from a release or a dated page | any page of the two will do · any account's release will do |
| 40 lists keep half, and exactly half is enough | `outside` is left out · files of the same time are not compared |
| after a good file refused: too few decisions, people, points or entries of `activation` | only files with the four keys, or of the same time, are compared · an empty list passes |
| after a good file refused: a protocol without its lists, a rail without a next fork | the rail may lose it · only the second fork counts |
| after a good file taken: what box 3 names, and the changes in another order | `meetings` has to keep half · changes are matched by place |
| after a good file taken: protocols in another order, another next fork, none where there was none | protocols are matched by place · there has to be a next fork |

*The 13 edited ones,* each red once too. `dated` is a fork that is set, with its date in every place and a release as its source:

| Edited | Before | Now |
|---|---|---|
| a fork set without a date | `set`, from `monero/pull/1` | `dated`, date `null` |
| … without a primary source | `set`, a date, from `monero.observer/x` | `dated`, from there |
| … whose source only begins like one | `monero/../../tevador/y` | `monero/releases/tag/../../../../tevador/y` |
| each of 90 other files | from `monero-site/x` · from `tevador/y?https://www.getmonero.org/` | each of 93: from `monero-site/releases/tag/x` · from `tevador/y?https://www.getmonero.org/2027/` · new: a height and no date, two names of channels |
| just inside a limit | a height, and a page of 2027, the date in no other place | both `dated` |
| under 70 % of the records · 186 of 265 are enough · the job refuses a smaller file | 10 messages, 10 people, 10 pull requests and `n − 162` decisions stay | 10 messages, 3 targets, 14 people, 14 pull requests and `n − 154` decisions |
| the hash of the tables | `7d303bf8…6b8531`, "its limits and patterns" | `1072286d…5ce221`, "the patterns in `RE`" |
| two next forks | the first and the last | the first also says `no date set` |
| a protocol twice · the same with only one of the four keys | the `id` of the first | that `id`, and `no date set` |
| a lost key, a fork twice and a figure twice | three problems | four: that fork is not named like one either |

*Measured once by the session:*
- **Both checks on the same inputs:** 56,000 altered files, 13,849 of them good, the same number of problems each time and no exception. Each of 26 changes on one side showed. The judge ran 21,559 of its own, with the same result.
- **Against the base:** with a full, an empty, a broken and a failing store, the address and the job give the same status, headers and bytes. Only a file that breaks a new rule differs.
- **The `verify` skill,** through a real HTTP server with a made-up store: the good file is `live` and given as it is, seven bad ones are refused and it stays, and a bad query is a 400.
- **Production's store,** 26 Dec, 06:17 UTC: the file of `0eac173`, no problem. **The preview,** a minute later: `src=upgrade` is a 200 and `live`, byte for byte what production gives.
- **Section 6** exits 0, on the code and again with the stamp. No page's size limit had to go up.

DECISIONS: none by Aqua in this session.
LEDGER-LINE: none.
INFERRED:
- **Box 1, one pair of four.** The file of `0eac173` has none of the four keys, so after the fixture that has them it is refused, four times `has lost`, here and over there. #280 asks for that, and box 7 for the rules there. The other three pass.
- **Box 2.** A third of `decisions` or `people` is already under the smallest size, so the test takes 12 of 31 and 10 of 28, which only the new rule refuses. Two changes have two points: there one is exactly half and passes.
- **Box 9 counts what this repository can change alone,** as in #280. What the review says about the shared rules, Medium ones too, goes to Aqua directly, as section 4 asks.
SCOPE SWEEP: `api/_updates-core.js` is used by `api/cron/upgrade.js` and `api/feeds.js`, and the gates `verify-upgrade` and `verify-addresses` name it. Of these only `verify-upgrade` changed. Under `app/src` only the version stamp did.
DISCLOSED:
- **The first comparison was too weak:** 4 of the 26 changes did not show in it. The files were then altered in more ways, and all of it ran again.
- **The count that #280 named is closed.** A channel that ends in `.title[0]` counts here as it does there.
- **37 of the 476 planted faults still turn nothing red.** Some change nothing, the others are no slip that somebody would make.
- **The other repository was cloned to read it,** and reading a deployment makes a share link that ends after 23 hours. No link or token was printed.
- **The browser gates did not run here.** CI runs them.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/281, a draft into `main`
NOTES, for L2:
- Low · the site compares with the last file that it took, the check there with the last commit. If two commits between two reads halve a list together, the site refuses the file until records are put back there or the stored one is cleared. `refusedSince` shows it.
- Low, older · when the stored file breaks a rule of today, the next one is compared with nothing (`api/cron/upgrade.js:117`) and the address is `unavailable`. So a stricter rule is tried on the stored file first.
- **`v7` still has the rules of `e6f4da8`,** at `84a0df1`. It needs these before the file with the four keys is at `main` over there.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -50 (#280)

- **VERIFY.** Live since 26 Dec (UTC) as `0bf9508`, and MATCHES its section 7. L2 ran the 19 gates again and compared the two checks on 30,000 copies. The preview gave the same bytes as production at six addresses, and three pages were the same but for the version. After the merge ten pages answer, the recorder missed no minute and Vercel shows no error.
- **ANSWERS to its notes.** The proposal for the shared rules is in at `0eac173`, with some rules more. The file with the four keys goes to `main` there on top of the newest daily one, once `v7` has the rules of #280; -48 and -51 bring them in. The rules were tried on the stored file first: one of its points broke them, the one that Aqua has taken out. From the next hourly run on the store has the file of `0eac173`, which passes. The two Low notes on `api/cron/upgrade.js` stay as they are: the file names seven repositories, and pull requests of one.
- **FOLDS.** None.
- **NEXT** on `main`: open.
