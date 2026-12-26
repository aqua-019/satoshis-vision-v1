---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-70
branch: claude/admiring-bell-rmtapr
base: main
status: in_progress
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

- [ ] The file at `main` of the other repository passes as before, and so does the copy with both newer keys.
- [ ] These pass: an account, a repository, its `releases`, `releases/latest`, `releases/tag/v0.18.5.1`, `issues`, an issue and a pull request with and without `#`, a `commit`, a `blob`, a gist with and without `?permalink_comment_id=`, a merge request, a paper as `2612.13694` and `2612.13694v1`, and addresses that end with `/`, `.html`, `.md`, `.txt` and `.pdf`.
- [ ] Refused with the place: at GitHub every other kind of address below a repository, a `commit` with an ending and any `?`; at a gist everything after its number; at `repo.getmonero.org` everything but a project, an issue and a merge request; elsewhere an address whose last part has another ending, also in capitals, before a `/`, before a `?` or a `#`, and when a letter or the dot is written with `%`.
- [ ] A date after the check is refused in `versions` and in `sizes`, and one of the same day passes.
- [ ] After the change every address of the site gives the bytes it gave before, with the stored file.
- [ ] Each new assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0.
- [ ] `security-auditor` read the diff in a fresh context and tried addresses of its own. No finding of Medium or higher is left in what this repository can change alone.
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

Also give: the base commit · each new assertion with the probe that failed it.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -56 (#284)

- **VERIFY.** Live since 26 Dec as `b702227`, and MATCHES its section 7. On the live site `fork` and `protocols` are what the whole answer has, `versions` and `sizes` are `null`, `part=news` is a 400, and the whole answer is the same to the byte.
- **INFERRED:** all stand.
- **ANSWERS to its notes.** The copy over there has them since `83c5fe8`, and its README says GB for `sizes`. The clash in `app/verify-future.mjs` and line 1003 of `verify-peers.mjs` on `v7`: ruled, and with the sessions that merge `main` there. The gap in the gate: C of this handoff. The other Low ones stay.
- **FOLDS.** None.
- **NEXT** on `main`: open.
