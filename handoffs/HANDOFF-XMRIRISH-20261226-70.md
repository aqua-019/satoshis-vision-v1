---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-70
branch: claude/admiring-bell-rmtapr
base: main
status: done
archived: false
mode: normal
outcome: "A link in the daily facts leads to a page that can be read, and nothing in them is dated after their check."
written_by: cowork
owner: claude-code
---

# HANDOFF — a link of the facts leads to a page

Base: `origin/main` at `b702227` (`b702227ea3144cdc730cecbee07a23632a7f6d2e`, the #284 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261226-70.md` first. The pull request goes into `main`.

Server code only, no page changes. Other sessions work on `v7` at the same time.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge, and nothing on the site changes by it.

## 1 · GOAL

- **Whoever follows a link from the Updates page lands on something to read.** The facts are written by a daily task, and no person looks at a link before a visitor does.
- **The rules here and in `aqua-019/irishupdates` are the same again.**

## 2 · CONTEXT

- `linkProblem` in `api/_updates-core.js` looks at the host and, at GitHub, at the account. Which kind of page an address leads to it does not ask yet.
- The other repository has the rules of this handoff since commit `83c5fe8`, `scripts/check-core.mjs`. L2 tried them there on the stored file (`39f15de`, 223 different links, no problem) and on 46 addresses.
- `versions` and `sizes` come into the facts after this is live and `v7` has it too.

## 3 · SCOPE

**IN**

**A. A link leads to a page.** The code from there, in the way this file writes things. `linkProblem` asks it last, and the problem reads `leads to a file and not to a page`:

```js
// A link leads to a page to read, never to a file to save. At the hosts where anybody can leave a file only these pages count,
// elsewhere the name at the end of the address decides.
const PAGES = {
  'github.com': /^\/[\w-]+(?:\/[\w.-]+(?:\/(?:issues|pulls|discussions|milestones|releases|tags|(?:issues|pull|discussions|milestone)\/\d+|commit\/[0-9a-f]{7,40}|releases\/(?:latest|tag\/[\w.+-]+)|(?:blob|tree)\/[\w.+/-]+))?)?\/?$/,
  'gist.github.com': /^\/[\w-]+(?:\/[0-9a-f]{20,40})?\/?$/,
  'repo.getmonero.org': /^\/[\w.-]+\/[\w.-]+(?:\/-\/(?:merge_requests|issues)\/\d+)?\/?$/,
};
const TO_READ = /\.(?:html?|md|pdf|txt)$/i, ENDING = /\.(?=[a-z\d]{1,12}$)\d*[a-z][a-z\d]*$/i, PAPER = /^\d{4}\.\d{4,5}(?:v\d+)?$/; // 2612.13694v1 is a paper
function leadsToAPage(u) {
  let path; try { path = decodeURIComponent(u.pathname); } catch { return false; }
  if (PAGES[u.hostname]) return PAGES[u.hostname].test(path) && (!u.search || (u.hostname === 'gist.github.com' && /^\?permalink_comment_id=\d+$/.test(u.search)));
  const name = path.split('/').filter(Boolean).at(-1) ?? '';
  return !ENDING.test(name) || TO_READ.test(name) || PAPER.test(name);
}
```

**B. No date after the check.** `versions[].on` and `sizes.on` are not later than the day of `checkedAt`: `versions[0].on is after the check`, `sizes.on is after the check`.

**C. The gate** `verify-upgrade` holds A and B, with the two lists of section 5 as tables, for a link in `sources` and one in `versions`. With it the small gap that #284 left in its notes: the rules for the two newer keys are tried on a bad file after a good one too.

**OUT:** every page · the jobs · hosts and accounts · what else the facts hold · the other repository (L2).

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the stored file passes before and after · every address of the site gives the bytes it gave · nothing goes out unchecked.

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
- Section 7 fits on one screen.

**For this change.**

- What a review says about the rules that both repositories share goes to Aqua directly, not into the pull request. A finding is worded there as a rule that is missing, without a recipe.
- No real store, GitHub or feed in a test.
- A page's size limit that the stamp alone crosses may be raised by 250 bytes. Name it.
- A known red in CI that is not yours: a shard that fails at "Install Chromium" before any gate ran. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] The file at `main` of the other repository passes as before, and so does the copy with both newer keys.
- [x] These pass: an account, a repository, its `releases`, `releases/latest`, `releases/tag/v0.18.5.1`, `issues`, an issue and a pull request with and without `#`, a `commit`, a `blob`, a gist with and without `?permalink_comment_id=`, a merge request, a paper as `2612.13694` and `2612.13694v1`, and addresses that end with `/`, `.html`, `.md`, `.txt` and `.pdf`.
- [x] Refused with the place: at GitHub every other kind of address below a repository, a `commit` with an ending and any `?`; at a gist everything after its number; at `repo.getmonero.org` everything but a project, an issue and a merge request; elsewhere an address whose last part has another ending, also in capitals, before a `/`, before a `?` or a `#`, and when a letter or the dot is written with `%`.
- [x] A date after the check is refused in `versions` and in `sizes`, and one of the same day passes.
- [x] After the change every address of the site gives the bytes it gave before, with the stored file.
- [x] Each new assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0.
- [x] `security-auditor` read the diff in a fresh context and tried addresses of its own. No finding of Medium or higher is left in what this repository can change alone.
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
MODEL: the lead for the code and the tests, `security-auditor`, `test-engineer` and `backend-api` as readers, `director-quality` as the judge, each on the model pinned for its seat in CLAUDE.md's lineup. No fallback.
EFFORT: the four seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 9 boxes, 1 open, the last one.
REVIEW: one round on `8f9fbf8` (the message was reworded afterwards, not the files), in fresh contexts, each finding reproduced by the judge. Two Medium, both in the gate: the days were only tried with a check from the day of the clock, and a changed row about the last push could no longer fail. `a4b04cf` closes them and the Low ones, but for one in NOTES. A second look at those lines and at these texts says PASS, and `e764390` closes its three Low ones. What concerns the rules that both repositories share goes to Aqua directly.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1 · FAIL · 2 Medium, `verify-upgrade.mjs · the day of the check · Medium` and `verify-upgrade.mjs · the row of a gist · Medium`. Round 2 · PASS · 3 Low, closed.

*Base: `b702227ea3144cdc730cecbee07a23632a7f6d2e`. The assertions,* in `verify-upgrade.mjs`, 146 now and 140 before. Each address is tried in `sources` and in `versions`:

| New | Red when |
|---|---|
| 60 addresses of a page pass | the endings to read are looked for in the whole address · a table gets the address as it is written |
| 63 refused at github.com | any `?` passes there |
| 20 at gist.github.com | the comment need not be a number · it may stand behind any `?` |
| 26 at repo.getmonero.org | it is judged like any other host · a gist's comment passes there too |
| 41 elsewhere | a letter written with `%` is not read · a `/` at the end hides the ending |
| no version and no size from a day after the check, the day itself is good | the day itself is refused · the clock, or the last good file, gives the day |

| Edited | Red when |
|---|---|
| the hash of the tables is `9147e755…97bfe0`, as at `83c5fe8` | one limit in a new table is another one |
| the rules of the two keys also after a good file, and the day with them | one of the five is only asked without a last good file · they rest after one with both keys, or with neither · only the first version is asked for its day |
| a headline leads to a page, a stored one too | `linkProblem` does not ask · the stored news do not |
| three older ones, with other addresses | a primary source anywhere in the address · a release below another word, or no `/` after `tag` · a repository asked about with more behind or before it, or a gist |

*Measured once:*
- **Boxes 1 and 5:** the file of `39f15de` and its copy with both keys pass here, at the base and over there. 1,757 answers of the seven public functions, from the stored value of the live site, are the bytes of the base, headers too. So are four runs of the job with today's feeds and the five answers after each.
- **Both copies of the rule** judge 1.49 million made-up addresses the same.
- **The `verify` skill:** behind a local server with a made-up store, four bad files were refused and the good facts stayed.
- **Section 6** exits 0, on the code and again with the stamp. No page's size limit had to go up.

DECISIONS: none by Aqua in this session.
LEDGER-LINE: none.
INFERRED: **box 3 is read by the code of section 3,** which both repositories share. "Any `?`" is one with something behind it, for a bare one leads to the same page. What the review says about that code goes to Aqua directly.
SCOPE SWEEP: `linkProblem` also judges the headlines. A new one that leads to a file is dropped, a stored one makes its part of the news count as never read. None of the links of the 520 headlines in today's feeds and of the 24 stored is refused. In `app/` only the version changes.
DISCLOSED:
- **In `8f9fbf8` two edited assertions held less than before,** those about the last push and the primary source. Since `e764390` none does.
- **The first comparison of the answers after each run of the job proved nothing:** they came from memory. The review saw it, and it was repeated with a clock that moves on.
- **The other repository was cloned to read it,** and reading the live answer made a share link that ends after 23 hours. No link or token was printed.
- **The browser gates did not run here.** CI runs them.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/285, a draft into `main`
LOG-LINE: the last line of `handoffs/LOG.md`, added with the stamp.
NOTES, for L2:
- **`v7`** has the rules of #281 at `559c6a8`. A merge of `main` brings those of #284 and these. The one clash is in `app/verify-future.mjs`, and the snapshot on its Updates page passes.
- Low · one stored headline that a tighter rule refuses empties its part of the news until the next run reads that feed. Dropping only that headline would do.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -56 (#284)

- **VERIFY.** Live since 26 Dec as `b702227`, and MATCHES its section 7. On the live site `fork` and `protocols` are what the whole answer has, `versions` and `sizes` are `null`, `part=news` is a 400, and the whole answer is the same to the byte.
- **INFERRED:** all stand.
- **ANSWERS to its notes.** The copy over there has them since `83c5fe8`, and its README says GB for `sizes`. The clash in `app/verify-future.mjs` and line 1003 of `verify-peers.mjs` on `v7`: ruled, and with the sessions that merge `main` there. The gap in the gate: C of this handoff. The other Low ones stay.
- **FOLDS.** None.
- **NEXT** on `main`: open.
