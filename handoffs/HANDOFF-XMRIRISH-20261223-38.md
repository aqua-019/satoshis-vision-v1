---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-38
branch: claude/trusting-cray-sf0xk1
base: main
status: in_progress
archived: false
mode: normal
outcome: "Every address of the site's API has one form, and a running copy of the server asks a source once for an answer it still holds."
written_by: cowork
owner: claude-code
---

# HANDOFF — one form for each address, one question for each answer

Base: `origin/main` at `5e727cc` (`5e727cc9162c260440c41ac8fce3194e0ed31532`, the #267 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261223-38.md`. The pull request goes into `main`.

One writing worker is enough. Server code only: no page changes. Another session works on `v7` at the same time (XMRIRISH-20261223-37). It touches no file under `api/`.

The repo is public. The pull request, the commits, section 7 and the LOG line say what the change does and what a caller gets. What the change prevents, what it would cost somebody, and anything that stays open goes to Aqua in the session's chat only.

## 1 · GOAL

- One answer has one address. Any other way to write it is refused before a node, the store, CoinGecko or GitHub is asked.
- An answer that is still good is given again by the copy of the server that holds it, also to visitors in another region.
- Nothing changes for the pages, on `main` or on `v7`.

## 2 · CONTEXT

Measured by L2 on 23 Dec on production. Re-measure a line number before relying on it.

- The edge keeps an answer under its address as typed. In the path every letter counts. In the query the order and the values count, percent-encoding does not.
- A request with an `Authorization` header is never answered from the edge (`x-vercel-cache: BYPASS`). `Cookie`, `Range`, `Accept`, `Accept-Language`, `Origin`, `Cache-Control`, `Pragma`, `If-None-Match` and the browser's name change nothing.
- A function reads the path as typed in `req.url`: `/api/%78mr` and `/api/xmr.js` give `Unknown endpoint` today, because the fallback in `api/xmr.js` (2556 to 2560) meets the raw text. What `req.url` holds behind the rewrite `/api/xmr/:path*` → `/api/xmr?_p=:path*` is not known from outside: step 0.
- The rewrite's `_p` wins over one that the caller adds to `/api/xmr/<path>`. `/api/xmr?_p=<path>` answers as well.
- `n` is clamped (`api/feeds.js` 688, 738, 1038, 1085), `src` and `handle` are put in small letters, `repo` is matched in any case (364). So today many texts give one answer.
- What the pages send, on both branches: `/api/xmr/<path>`, `/api/xmr/blocks?limit=100`, `/api/nodes`, `/api/status`, `/api/markets?days=<days>`, `/api/releases?src=ledger`, `/api/feeds?src=<src>`, the same with `&n=`, `&res=`, `&handle=`, `&repo=<encodeURIComponent>`, and for CoinGecko `path`, `ids`, `vs_currencies`, `include_24hr_change` or `path`, `vs_currency`, `days`, in this order. L2 recorded 31 addresses on 16 pages of the #267 preview. All are in the plain form of section 3, and none has an `Authorization` header.
- `api/markets.js` and `api/nodes.js` hold their answers in memory. `api/coingecko.js` holds its last good ones (`lastGoodCache`), but asks CoinGecko first each time. `api/feeds.js` and `api/releases.js` hold nothing.
- `storeRead` in `api/_releases-core.js` is also what the recorder and the other jobs read before they write.

## 3 · SCOPE

**IN**

**Step 0. What `req.url` holds behind the rewrite.** Before anything else, one throwaway commit on the session's branch: `/api/xmr/tip` answers with a header that repeats `req.url` and `req.query`. Read it on the branch's preview for `/api/xmr/tip`, `/api/xmr/%74ip`, `/api/xmr/tip?_p=x`, `/api/xmr/tip?path=x` and `/api/xmr?_p=tip`, put the five answers in section 7, and take it out again. If the typed path cannot be told from the plain one, STOP and return `QUESTION:` with the five answers.

**A. One form.** A shared check in `api/_query.js`, called first by all seven public functions (`xmr`, `feeds`, `releases`, `coingecko`, `markets`, `nodes`, `status`).

1. The path as typed is the plain one: `/api/feeds` and nothing else. For `api/xmr.js` it is `/api/xmr`, or `/api/xmr/` and what the rewrite put in `_p`. So `/api/xmr?_p=…` is refused, and `path` and `_p` from a caller are too.
2. Each parameter is there once, with a value in its plain form: a number as it is printed, without sign, spaces or leading zeros, and inside its range; `src`, `res`, `range` and `handle` in the letters of their lists; `repo` in the spelling of `GH_ALLOWED`. What is clamped or replaced by a default today is refused, also where a comment promises that it never will be (`parseDays` in `api/markets.js`, an unknown `range`).
3. The parameters stand in the order in which the pages send them. An address without its optional ones stays good.
4. In `/api/xmr/block/<ref>/weights` a height has no leading zero and a hash has small letters. The lookups that the edge does not keep, or keeps for seconds, go on taking a hash in capitals.
5. A request with an `Authorization` header is refused. The jobs under `api/cron/` keep theirs: they do not call the check.
6. Refused is 400 `{ "error": "unknown address" }` with `no-store`. Today's own 400 and 404 texts stay where they say more.

**B. Held answers.** For `api/feeds.js` and `api/releases.js`, a small shared module: the finished answer (status, headers, body), under the values that A has checked, for as long as its own `s-maxage` says.

1. Questions that come while the first is still being answered wait for it.
2. An answer given again is the same bytes, and its `s-maxage` is what is left of it, at least 1. So nothing gets older than it can today.
3. A degraded answer is held as long as its own short `s-maxage`. An error of the function itself is not held.
4. At most 64 answers, the oldest goes first.
5. Not in `storeRead`, and not in anything a job under `api/cron/` calls. A job that reads an old blob and writes it back loses minutes.
6. `api/coingecko.js`: a last good answer that is younger than its tier's `s-maxage` is given without asking, with rules 1 and 2. What it does when CoinGecko fails stays.

**C. Tests.** One new file, `api/_tests/verify-addresses.mjs`, with its step in `.github/workflows/ci.yml`: A as a table (address, answer, how often a source was asked), B on a stubbed clock. It also reads every `/api/` address out of `app/src` and proves that each is plain, so that a page can never be refused. For the pages of `v7`, which are not on this branch, it has their list: `src=blockrecord`, `blockfees`, `blockattr`, `chainrecord`, `poolrecord&res=1m`, `/api/xmr/mempool/queue`, `/block/<height or hash>`, `/tx/<id>`, `/decoys/<id>`, `/block/<ref>/weights`.

**D. From the notes of -34.** Its first open guard gets its check: a block whose height is text is no answer, one more entry in group 34's list.

**E. Head comments of the seven functions:** one line on the plain form, and for the ones in B what is held and for how long.

**OUT:** held answers for `/api/xmr/…` (they come with the way the pool is read, the next handoff on `main`) · a limit on how often one caller may ask · `vercel.json` · the jobs under `api/cron/` · `app/src`, but for the version stamp · the relay · the edge times themselves.

**CITES:** I-01, I-02, I-05, I-06, R-01, R-03, R-04, R-07, R-08.

**PINS:** the bytes, status and `Cache-Control` of the first answer to every plain address are today's · the recorder reads and writes the store as often as today, and never a held value · a held answer never outlives its own `s-maxage` · no answer names a caller's text back · no new dependency.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**For this change.**

- Step 0's one push comes before the gates. It is the only exception to the push rule above.
- No load test, on production or on a preview. Single requests only, and no more than are needed.
- No real node, store, CoinGecko or GitHub in a test.
- An existing test that uses an address A refuses (`verify-queue.mjs` writes `/api/xmr?_p=…`), or that holds a clamp, changes to the plain form or to the refusal, and only that far. A stubbed request without a `url` gets one. List each with its old and new text.
- A function that cannot find its own `req.url` refuses. It never takes the request for plain.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] Step 0's five answers are in section 7, and the throwaway is out of the tree.
- [ ] For each of the seven functions: a percent-encoded letter in the path, the function's file name with `.js`, a capital letter in the path, and an `Authorization` header give 400, and no source is asked. Fails when: one of them gives 200.
- [ ] `/api/xmr?_p=tip`, and `/api/xmr/tip` with a `path` or `_p` of the caller's own, give 400 or the plain answer from the edge, never a second question to a node. Section 7 says which.
- [ ] Each parameter: capitals, a sign, a leading zero, a space, an empty value, one twice, one out of range and a changed order give 400, and no source is asked. Fails when: a value is clamped.
- [ ] Weights: `/block/0<height>/weights` and a hash with one capital letter give 400, and no node is asked. `/tx/<id in capitals>` still answers.
- [ ] Every address found in `app/src` and in the list for `v7` is plain. Fails when: a page's address is written in capitals or in another order on a broken copy.
- [ ] The first answer to each plain address has today's bytes, status and `Cache-Control`, proven against the old functions on the same stubs.
- [ ] Ten questions at once for one held address ask the store once, or CoinGecko or GitHub once. So do ten in a row inside its time. After it, one more.
- [ ] An answer given again has the same bytes, and its `s-maxage` plus its age is never more than the first one's. Fails when: a full `s-maxage` is sent again.
- [ ] A degraded answer is asked for again after its own short time. A function error is asked for again at once.
- [ ] The jobs: with an answer held in the same process, a run of the recorder reads the store itself. Fails when: a held blob reaches `storeWrite`.
- [ ] No more than 64 answers are held.
- [ ] D's check turns red on a broken copy.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new value.
- [ ] The section 6 commands exit 0.
- [ ] Re-judged in a fresh context by `director-quality`: a plain address that is refused, one that is not plain and gets through, and a job that meets a held value. No finding of Medium or higher is left. A finding on what stays open goes to Aqua, not into the repo.
- [ ] On the preview, one request each: every address of the pages gives 200, and one of each refused kind 400. The preview's own pages `/`, `/live/mempool`, `/live/network`, `/live/markets`, `/future`, `/about/sources` and one transaction show no failed `/api/` request.
- [ ] Section 7 is filled, the LOG line is in and CI is green on the last commit of the pull request into `main`, opened as a draft before the stamp commit, with Known limits in its text as far as a caller meets them.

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

Also give: the base commit · step 0's five answers · the plain form of every address, as a table · each new assertion with the probe that failed it · each edited one with its old and new text.

## 8 · FEEDBACK (L2 to L3, read first)

**L2 RESOLUTION · round 1 · to -34 (#267)**

- **VERIFY:** MATCHES section 7. Live since 23 Dec, 16:23 UTC, as `5e727cc`. L2 reckoned the weights of 12 blocks on the preview and three on production by its own formula: every transaction equal, every sum exact. 740 of 740 payouts of a P2Pool block add up to its reward. Nine kinds of failing nodes on six addresses gave the right word. 8,000 runs of the first times against a model of L2's own: no difference. The recorder lost no minute at the deploy.
- **ANSWERS.** Its proposal for the ledger, 404 only on a node's word, goes to Aqua with the next ledger lines. Of its three open guards the first is D here. The two others stay.
- **FOLDS.** None.
- **NEXT** on `main`: how the pool is read. Every read asks for every transaction again.
