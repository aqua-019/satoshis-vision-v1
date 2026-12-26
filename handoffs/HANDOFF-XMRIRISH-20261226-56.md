---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-56
branch: claude/zen-allen-mz2z0i
base: main
status: done
archived: false
mode: normal
outcome: "The new pages can ask for one part of the daily facts, and the facts can say which versions are current and how large the chain is."
written_by: cowork
owner: claude-code
---

# HANDOFF — two more kinds of facts, and an address for each part

Base: `origin/main` at `0748b48` (`0748b4802270c545e1401f3d8926a898e81c7798`, the #281 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261226-56.md` first. The pull request goes into `main`.

Server code only, no page changes. Other sessions work on `v7` at the same time.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge, and nothing on the site changes by it.

## 1 · GOAL

- **A page asks for the part that it shows** and not for the whole answer of 98 kB.
- **The facts can hold two things more:** the current versions of the programs that the site recommends, and the size of the chain.

## 2 · CONTEXT

- `/api/feeds?src=upgrade` gives the whole answer: `source`, `status`, `facts`, `file`, `github`, `news`. The facts come from `data/updates.json` in the public repository `aqua-019/irishupdates`, are read every hour, and are checked by `api/_updates-core.js`.
- An unknown key is refused. So the rule comes first and the file after it, as with the four keys of #280. L2 writes the same rule there and the first entries once this is live.
- V7 gets 30 new pages. `no date set` is typed in 11 files outside the Updates page today, six of the new pages show `protocols`, and Node, Mine and Superstress name versions and sizes that change every few weeks.
- One answer has one address (`api/_query.js`), and `verify-addresses` holds every one.

## 3 · SCOPE

**IN**

**A. Two keys more in `SHAPE`,** both may be missing, and once they are there they stay:

```js
versions: opt(list(obj({
  id: oneOf('monero', 'p2pool', 'xmrig', 'monero-node', 'superbrain', 'superpay', 'monerospace', 'superstress', 'superatomic'),
  name: s(30), value: s(16), on: day, note: s(120, 0), links }), 3, 12)),
sizes: opt(obj({ full: num(100, 5000), pruned: num(20, 2000), on: day, note: s(160, 0), links })),
```

`value` is a version and nothing else: two to four numbers with dots between them. No `id` stands there twice. `pruned` is smaller than `full`. `versions` falls under the rule that a list may not lose more than half at once.

**B. Four accounts more:** `brainchainz`, `deverickapollo`, `SChernykh`, `xmrig`.

**C. An address for each part:** `/api/feeds?src=upgrade&part=fork`, `protocols`, `versions` and `sizes`. The answer has `source`, `status`, `facts` with `schema`, `checkedAt` and the one key, and `file`. A key that the stored file lacks is `null`. The facts pass the same check as a whole before a part goes out, and when they do not, the part is unavailable as the whole is. Caching as today. Any other `part`, or one that is written in another way, is 400 as elsewhere. The whole answer keeps its address and its bytes.

**D. The gates** `verify-upgrade` and `verify-addresses` hold A to C, with one copy of the file that has both keys.

**OUT:** every page · the jobs · the check in the other repository (L2) · what else the facts hold.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the stored file passes before and after · nothing goes out unchecked · no address but the four new ones changes.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion.
- One round of review. What is Low after it goes into `NOTES:`.
- Section 7 fits on one screen and a half.

**For this change.**

- What a review says about the rules that both repositories share goes to Aqua directly, not into the pull request.
- No real store, GitHub or feed in a test.
- A page's size limit that the stamp alone crosses may be raised by 250 bytes. Name it.
- A known red in CI that is not yours: a shard that fails at "Install Chromium" before any gate ran. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] The file at `main` of the other repository passes as before, and so does a copy with both keys. After that copy, a file without them is refused, `has lost`, for each.
- [x] Refused with a problem that names the place: a version `v1.2`, `latest`, `1.2.3-rc1` or `1.2.3.4.5`; one `id` twice; `pruned` as large as `full`; a tenth kind of program; a list that lost more than half; a link to an account that is not on the list.
- [x] Each of the four parts gives the key as the whole answer has it, with the same `checkedAt` and `file`, and nothing of `github` or `news`. Fails when: a part goes out of a file that the check refuses.
- [x] A part that the stored file lacks is `null` with `status` live. With no stored file, and with a store that does not answer, a part is unavailable with the short time to live.
- [x] `part=news`, `part=`, two parts, `part` before `src`, `PART=fork` and a part on another `src` are 400, never cached, and the store is not asked.
- [x] The whole answer is byte for byte the one of the base, for a stored file with and without the new keys but for these keys.
- [x] Each new assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0.
- [x] `security-auditor` read the diff in a fresh context. No finding of Medium or higher is left in what this repository can change alone.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
- [ ] The draft pull request into `main` is open with Known limits in its text, the stamp commit is pushed, and CI is green on it.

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
MODEL: the lead for the code and the tests, `security-auditor` as the judge, `test-engineer` and `backend-api` as readers, `director-quality` for the check of what they found and of its fix, each on the model pinned for its seat in CLAUDE.md's lineup. No fallback.
EFFORT: the four seats as pinned, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 10 boxes, 1 open, the last one.
REVIEW: one round on `9137aa3`, each seat in a fresh context. Ten findings, all checked by `director-quality`: 1 Medium, 5 Low about three things, and 4 that are none, or about the rules that both repositories share. These go to Aqua directly. The Medium was a gap in the test and not in the rules: each new rule was only tried on a file that has both keys. It and the Lows are fixed in `339483c`, and a second look at those lines says PASS, with two Low that are in NOTES. XMRHUB's address in `dbb4444` got a short look of its own by `security-auditor`: PASS, with three Low that are older, in one line of NOTES.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1 · FAIL · 1 Medium, `verify-upgrade.mjs · a rule tried only beside the other key · Medium`. Round 2 · PASS · 0.

*Base: `0748b4802270c545e1401f3d8926a898e81c7798`, `origin/main` with #281.*

*The size of the four answers,* in bytes, with gzip in brackets. The whole answer has 92 kB, and 98 with `github` and `news`.

| Part | With the file of `39f15de` | With both keys, made up |
|---|---|---|
| `fork` | 1,242 (708) | the same |
| `protocols` | 9,139 (2,925) | the same |
| `versions` | 186 (155), `null` | 915 (416) for five programs |
| `sizes` | 183 (153), `null` | 303 (230) |

*The 12 new assertions,* all in `verify-upgrade.mjs`, 140 now and 128 before:

| New | Red when |
|---|---|
| a file may have both keys, one or none, also after a good file without them | they only come together |
| after a good file with both: refused when either is lost, or null | a lost `versions` is not missed |
| a version is two to four numbers with dots | any count of numbers will do |
| each of the nine kinds of program once, and no tenth | one `id` twice passes · a tenth passes |
| `pruned` is smaller than `full` | as large passes |
| all this too when the file has only that one key, for the first and the last record | a rule only beside the other key, or beside `protocols` · the first or the last is left out |
| after a good file with only one of the two, that one is asked for, and half of `versions` | it is missed only after both · half counts only beside `sizes` |
| the four accounts, in their own letters | `schernykh` · any link in `sizes` |
| the job takes a file with both, then none that lost either | the job compares with nothing |
| the whole answer has these keys in this order, and the facts as stored | `file` before `facts` |
| a part is that key of the whole, `null` when the file lacks it, and nothing else | it is left out then · `github` goes out too |
| a fault while an answer is made: unavailable, the whole and each part | a part gets the whole one |

*The 4 edited ones:*

| Edited | Now also | Red when |
|---|---|---|
| the hash of the tables, still `1072286d…5ce221` | what came here first is taken out and compared by itself | `pruned` from 10 · a fifth account |
| 41 lists keep half, 40 before | `versions` | it is left out |
| unavailable, in 13 states | each part | a part goes out unchecked · it is kept for 15 minutes |
| another address is a 400 | every other key of the facts as a part, other spellings, `no-store` | any text is a part · a fifth part · a refusal may be kept |

`verify-addresses.mjs` has 69 as before, and the parts are rows of its tables. 15 of them were red once: a part with another time, any text as a part, a part in any place, parts for another `src`, and parts that are not held or held under one name.

*Measured once by the session:*
- **Box 1:** the file of `39f15de` passes both checks. With both keys the old one refuses it, the new one takes it, and after that `has lost` comes for each.
- **Against the base:** the whole answer is the same in 21 states of the store, but for the new keys. Of 1,506 requests to all addresses 10 differ: the four new addresses, and the text of six 400s. A reader compared 46,904 requests and 28,000 altered files, with the same result.
- **The `verify` skill:** through a real HTTP server with a made-up store, and on the preview with the real one: `part=fork` is a 200 and `live`, `versions` and `sizes` are `null` and `live`, `part=news` and `part` before `src` are a 400 with `no-store`. `/operate/peers` at 390, 768 and 1440, and without scripts: only the address of XMRHUB is another.
- **Section 6** exits 0, on the code and again with the stamp. No page's size limit had to go up.

DECISIONS:
- **XMRHUB has moved, Aqua, 26 Dec.** Both its links in `app/src/pages/future/data.ts` go to `https://xmrhub.io/`, their label is `xmrhub.io`, and the two lines of `app/verify-future.mjs` that name the host follow. The limit: nothing else on any page. With the old address one of its 158 checks is red, `VISIT href points at the partner`. Of 213 served files two are others, source maps aside, and only in the address.
LEDGER-LINE: none.
INFERRED:
- **C, "written in another way … as elsewhere".** In the query a percent-encoded letter or an empty pair makes no other address, for the parts as for every `src`: `part=f%6Frk` is a 200, from the same held answer. The comment in `api/feeds.js` says it now. To be stricter for the parts alone is one line.
- **Both keys are made up** in the tests (`api/_fixtures/irishupdates-versions-sizes.json`), because no file over there has them yet.
SCOPE SWEEP: `api/_updates-core.js` is used by `api/cron/upgrade.js`, which did not change, and `api/feeds.js`. No page asks for a part yet. Under `app/src` only the version stamp and XMRHUB's address changed.
DISCLOSED:
- **Some 400s have another text.** `?src=zz9&part=x` said `unknown parameter` and says `unknown src`. It is still a 400 with `no-store`, and nobody is asked.
- **Two comments in `data.ts`** quote XMRHUB's old label, so they changed too.
- **`xmrhub.io` was not opened,** the session's network does not allow it. XMRHUB's own posts of October announce the move.
- **The other repository was cloned to read it,** and reading the preview makes a share link that ends after 23 hours. No link or token was printed.
- **Of the browser gates only `verify-future` ran here,** with this machine's browser. CI runs all.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/284, a draft into `main`
LOG-LINE: the last line of `handoffs/LOG.md`, added with the stamp.
NOTES, for L2:
- **For the copy over there:** `versions` and `sizes` in `SHAPE`, `version` in `RE`, `versions` in `LASTING`, the three lines after `curveText.names` in `checkUpdates`, and the four accounts. In the same order the hash of the tables, as the test computes it, is `6d5017f3…98bb`.
- **`sizes` says no unit,** neither in the rule nor in the answer. By its limits it is GB. The README over there should say so.
- **Two parts can come from two files,** for 15 minutes here and up to an hour more at the edge. A page that shows both compares `checkedAt`, or a date of the fork can stand beside "no date set".
- **`v7`** has the rules of `ec2f698` at `c055258`. After those of #281, which come with -51, it needs these too, before a file with either key is at `main` over there. A step back to older code has the same limit. And its `app/verify-peers.mjs`, line 1003, asks for `xmrhub.org`: it turns red with the merge of `main` until it follows.
- **The job asks for the last push of 7 repositories,** and `repos` names 7 today. An eighth, for example at one of the new accounts, gets no `pushes`.
- **XMRHUB, left as ruled:** the link to `@XMRHub_org`, an account that calls itself legacy now, and the picture of 18 August, from before the relaunch.
- Low · the new rules are not tried on a bad file after a good one. The address checks without the last file, so nothing gets out. One line closes it, tried by the review: `previous: alone(key)` as a second case.
- Low, older · the comment in `api/feeds.js` promises `unknown address` for each other way to write one, and many say `unknown parameter` or `unknown src`.
- Low, older · `verify-addresses.mjs` does not try whether the answers of `codebase`, `chainrecord` and a few others are held.
- Low, older · in `app/verify-future.mjs` no check clicks through to a partner, so the list of hosts in line 319 does nothing. The pattern in line 662 ignores the path, and no check reads the address in the brief's list of links.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -53 (#281)

- **VERIFY.** Live since 26 Dec as `0748b48`, and MATCHES its section 7. The hourly job took the file of `39f15de` at 13:52 UTC with no problem, and the site gives out its 31 keys.
- **INFERRED:** all stand.
- **ANSWERS to its notes.** The first: L2 never puts two commits on `main` there within an hour. The second: a stricter rule is tried on the stored file first, as before. The third: `v7` gets these rules with -51.
- **FOLDS.** None.
- **NEXT** on `main`: open.
