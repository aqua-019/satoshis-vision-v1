---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-56
branch: claude/zen-allen-mz2z0i
base: main
status: in_progress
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

- [ ] The file at `main` of the other repository passes as before, and so does a copy with both keys. After that copy, a file without them is refused, `has lost`, for each.
- [ ] Refused with a problem that names the place: a version `v1.2`, `latest`, `1.2.3-rc1` or `1.2.3.4.5`; one `id` twice; `pruned` as large as `full`; a tenth kind of program; a list that lost more than half; a link to an account that is not on the list.
- [ ] Each of the four parts gives the key as the whole answer has it, with the same `checkedAt` and `file`, and nothing of `github` or `news`. Fails when: a part goes out of a file that the check refuses.
- [ ] A part that the stored file lacks is `null` with `status` live. With no stored file, and with a store that does not answer, a part is unavailable with the short time to live.
- [ ] `part=news`, `part=`, two parts, `part` before `src`, `PART=fork` and a part on another `src` are 400, never cached, and the store is not asked.
- [ ] The whole answer is byte for byte the one of the base, for a stored file with and without the new keys but for these keys.
- [ ] Each new assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0.
- [ ] `security-auditor` read the diff in a fresh context. No finding of Medium or higher is left in what this repository can change alone.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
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
LOG-LINE:
NOTES:

Also give: the base commit · each new assertion with the probe that failed it · the size of each of the four answers.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -53 (#281)

- **VERIFY.** Live since 26 Dec as `0748b48`, and MATCHES its section 7. The hourly job took the file of `39f15de` at 13:52 UTC with no problem, and the site gives out its 31 keys.
- **INFERRED:** all stand.
- **ANSWERS to its notes.** The first: L2 never puts two commits on `main` there within an hour. The second: a stricter rule is tried on the stored file first, as before. The third: `v7` gets these rules with -51.
- **FOLDS.** None.
- **NEXT** on `main`: open.
