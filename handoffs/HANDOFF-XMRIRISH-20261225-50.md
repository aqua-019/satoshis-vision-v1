---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-50
branch: claude/sharp-dijkstra-4wuakh
base: main
status: done
archived: false
mode: normal
outcome: "The site's server takes a facts file that also holds the forks, the sentences on the curves, the words of two drawings and the five protocols, so that no page has to have them typed in."
written_by: cowork
owner: claude-code
---

# HANDOFF — the facts file may hold four more entries

Base: `origin/main` at `2f25a45` (`2f25a45f9a76e890489c16927844bd354818eef8`, the #278 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-50.md` first.

One writing worker is enough. Server code only, no page changes. Two other sessions work on `v7` at the same time.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge.

## 1 · GOAL

- **Everything the site says about the upgrade can come from the daily checks.** The file that they write may hold it, and the server lets it through.
- **Nothing breaks on the way.** Today's file goes on passing until the new one is there, and an entry that is there once cannot get lost unseen.

## 2 · CONTEXT

Aqua ruled on 25 Dec that every figure and detail about the upgrade comes from the scheduled checks, and none is typed into the site.

- **The file** is `data/updates.json` in the public repository `aqua-019/irishupdates`. The job `/api/cron/upgrade` reads it from `main` there every hour and keeps the last good one. `api/_updates-core.js` decides what is good, by hand-copied rules of `scripts/check-core.mjs` there. An unknown key makes a file bad.
- **The new rules and the new file** are at commit `ec2f698efe09016f9c5cc07828ce0e8d9ec6b5ce` of that repository, on the branch `next`: 89,380 bytes. L2 brings them to `main` there once this handoff is live, never before. All keys of today have the same content in it.
- **What is new in the rules:**
  - four keys that a file may do without: `phases`, `curveText`, `drawings`, `protocols`. `SHAPE` there has their form, and `README.md` says what they hold;
  - a key of the last good file that is missing in the new one is a problem: `has lost <key>`;
  - no fork twice in `phases` and one `next` at most, no protocol twice, and no figure twice in one protocol;
  - the host `cuprate.org`, and the account `Cuprate` at GitHub.
- **L2 tried it on a copy.** Both files pass. On 12,000 damaged copies the check there and the one here found the same number of problems each time. Of the 19 gates in `api/_tests/` one turned red, `verify-upgrade.mjs`, in one place: the hash of the tables.

## 3 · SCOPE

**IN**

**A. The rules.** `api/_updates-core.js` gets the rules of the commit above, and its header and the note in `verify-upgrade.mjs` name it. A problem still never says what the file has there. The hash in the test becomes the one of the new tables.

**B. The tests.** The file of that commit lies among the fixtures beside today's, and both pass. The cases of section 5 are added.

**C. The ledger.** These three lines go to the end of `handoffs/PLANNING-LEDGER.md`, word for word. The first is the one that -49 proposed.

```
- I-11 · 2026-12-25 · A stored record is begun anew only when the store says that its key does not exist, and a write counts only when the store says that it was done · source Aqua, 2026-12-25
- R-14 · 2026-12-25 · Every figure and state about the upgrade that the site shows comes from the file of R-13, on every page, and none is typed into the code. The scheduled checks write it once a day, which takes the place of the six hours in R-10. What the checks have no source for is not shown · source Aqua, 2026-12-25
- R-15 · 2026-12-25 · Text on every page is readable in all three themes: 12 px or larger at every width, and at least 4.5 to 1 against what is behind it, or 3 to 1 where it is large. This replaces R-11 · source Aqua, 2026-12-25
```

**OUT:** any page · the job, the address and what they answer · a change to the other repository · the content of the file.

**CITES:** I-01, I-05, I-06, R-01, R-02, R-03, R-04, R-07, R-10, R-13. I-11, R-14 and R-15 are new with this handoff.

**PINS:** a file without the four keys passes as long as the last good one has none of them either · every address gives the bytes it gives today · no code is loaded from the other repository, only data.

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

- No real store, GitHub or feed in a test.
- A page's size limit that the stamp alone crosses may be raised by 250 bytes. Name it.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] Today's file and the one of the commit above both pass. Fails when: the four keys are asked for, or unknown.
- [x] After a good file with the four keys, one without `phases`, `curveText`, `drawings` or `protocols` is refused, and the job keeps the last good one. After one without them, one with them is taken. Fails when: a key gets lost and the file passes.
- [x] Each of these is refused: two `next` forks, a fork twice, a protocol twice, one of the five missing, a figure twice in one protocol, a tone that is none of the three, a part of an address with a length of 0, `<b>` in a `now`, a figure without a link, and an unknown key inside a protocol.
- [x] A link to `https://cuprate.org/…` and one to `https://github.com/Cuprate/…` pass. One to `https://user.cuprate.org/…` and one to `https://github.com/cuprate/…` do not.
- [x] On the same inputs the check here and the one at `ec2f698` find the same number of problems with no exception, compared once by the session and not in CI. Fails when: a limit, a host or an account differs.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [x] Re-judged in a fresh context by `director-quality`: a way in which a file that passes loses something or carries something it should not. No finding of Medium or higher is left.
- [x] On the preview `src=upgrade` answers with a 200 and `live`.
- [x] The three lines of C stand at the end of the ledger, word for word, and no other line of it changed.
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
MODEL: the lead for the code, `security-auditor`, `backend-api` and `test-engineer` as readers, `director-quality` as the judge, each on the model pinned for its seat in CLAUDE.md's lineup. No fallback.
EFFORT: the four seats as pinned, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 10 boxes, 1 open, the last one.
REVIEW: `director-quality` · fresh context yes · 1 round, PASS for what this repository can change alone, with nothing of Medium or higher there · not reproduced 0. For the rules that both repositories share see DECISIONS
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1 · Low · `api/_tests/verify-upgrade.mjs` · the code was right, but 17 of the reviewers' 64 planted faults turned nothing red. FIXED in the second commit. The judge's seat then looked at those lines alone and found two Low, FIXED with the lines that it had run itself. The other Low ones are in NOTES.

*Base: `2f25a45f9a76e890489c16927844bd354818eef8`, `origin/main` with #278.*

*The 28 new assertions,* all in `verify-upgrade.mjs`, 116 now and 88 before, and what was planted to turn each red, 51 faults in all:

| New | Planted |
|---|---|
| the file with the four keys passes | the keys are unknown |
| refused: a host under one on the list · `www.` before one · `cuprate` at `github.com` | each is let in |
| links to `cuprate.org` and to `Cuprate` pass | each is off its list |
| refused: two `next` · a fork twice · a protocol twice · a figure twice · the same in the last protocol | each rule gone, and each one looking at some records only |
| refused: four protocols · another tone · a length of 0 · `<b>` · a figure with no link · one without `links` | each limit widened |
| refused: an unknown key in a protocol · one in the drawings · `curveText` without `links` · an audit with another tone | any key allowed, a missing one too, and the two records not looked into |
| these 15 again, with only that one of the four keys in the file | forks and protocols count only together |
| after a good file with the four, refused: any of them lost, all lost, `null` in its place | the rule gone, one key left out, a stop after the first, `null` taken for missing |
| a last good file with only one of the four asks for that one | only one with all four asks |
| a last good file without one, or without all four, does not, and they may come | a key that was never there counts as lost, a new one is a problem |
| a lost key, a fork twice and a figure twice are three problems, with no name in them | a stop at the first, a fork named, a key counted that is none of ours |
| 186 of 265 records are enough, 185 are not | the new lists do not count |
| the job refuses a file that has lost one, and the last good one stays in the store and in the answer, up to 30 days on | the job forgets the last good one at once, after a day or after 20, the address after 7 |
| the job takes the new file after one without the four, and the address gives it as it is | the answer leaves out `protocols` |

*The two edited ones,* each red once too: the hash of the tables, `dd45b973…82455a` before and `7d303bf8…6b8531` now, and the name `today's file passes`, now `the first file passes, which has none of the four keys`.

*Measured once by the session:*
- **Both checks on the same inputs:** 119,476 cases, 25,577 of them good files, the same number of problems each time and no exception. Each of 641 changes to one limit, host, account or rule on one side showed.
- **Against the base:** the address and the job give the same status, headers and bytes with a full, an empty and a failing store. Only a file with the four keys differs.
- **The `verify` skill,** through a real HTTP server with a made-up store: the new file is `live` and given as it is, one that has lost a key is refused and the good one stays, and a bad query is a 400.
- **Section 6** exits 0, on the code and again with the stamp. No page's size limit had to go up.
- **The preview,** 26 Dec, 03:53 UTC: `src=upgrade` is a 200 and `live`, with today's file as its facts.

DECISIONS:
- **Ruled by Aqua on 26 Dec, for this pull request.** It goes up with the rules of `ec2f698` as they are, so box 7 counts what this repository can change alone. What the review says about the shared rules is fixed in both repositories with a handoff of its own, before `v7` goes live.
LEDGER-LINE: none beyond the three of C, which are in.
INFERRED: a key that is there as `null` is refused for its form and not as lost, as over there.
SCOPE SWEEP: `api/_updates-core.js` is used by `api/cron/upgrade.js` and `api/feeds.js`, and the gates `verify-upgrade` and `verify-addresses` name it. Of these only `verify-upgrade` changed. Under `app/src` only the version stamp did.
DISCLOSED:
- **The rules see that the four keys are there, not how much is in them.** A file whose lists inside a protocol got shorter still passes, here and over there.
- **One input counts differently.** A reader found it outside the cases above: a channel whose name ends in `.title[0]` is two problems here and one there. It is older than this change, and both refuse the file.
- **Today's file is two files.** The fixture is the first one, of `b01f35e`. The one at `main` over there, `50191c8`, has one pull request less and passes too.
- **The other repository was cloned to read it,** and reading a preview makes a share link that ends after 23 hours. No link or token was printed.
- **The browser gates did not run here.** CI runs them.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/280, a draft into `main`
NOTES, for L2:
- **The new file must not be older than the last good one.** Its `checkedAt` is 25 Dec, 14:20. If a daily check goes to `main` over there first, the job refuses it with `checkedAt is older than the last good file`, until a later check has written it anew.
- **`v7` needs these rules before the new file is at `main` over there.** Its previews read the same store, and with the old rules `src=upgrade` is `unavailable` as soon as the new file is in it.
- Low, by design · when a rule gets stricter, try it on the stored file first. If that one no longer passes, the next is compared with nothing, and a lost key goes unseen once.
- Low, older, out of scope · `api/cron/upgrade.js` asks for the last push of the file's first seven repositories only, and keeps the pull requests of a fourth repository at their first state.
- What the review says about the shared rules goes to Aqua directly.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -49 (#278)

- **VERIFY.** Live since 25 Dec as `2f25a45`, and MATCHES its section 7. L2 ran the 19 gates again, compared the two checks on 30,000 copies and planted 13 faults: 12 were caught, and the other changes nothing. After the merge the recorder's runs were fine, all records were whole and the other jobs saved.
- **ANSWERS to its notes.** The review's note on the shared rules goes to Aqua.
- **FOLDS.** Its ledger line is I-11, in C here.
- **NEXT** on `main`: open.
