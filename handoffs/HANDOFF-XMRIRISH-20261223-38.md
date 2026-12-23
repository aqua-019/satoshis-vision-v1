---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-38
branch: claude/trusting-cray-sf0xk1
base: main
status: done
archived: false
mode: normal
outcome: "Every address of the site's API has one form, and a running copy of the server asks a source once for an answer it still holds."
written_by: cowork
owner: claude-code
---

# HANDOFF — PARTIAL: one form for each address, one question for each answer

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

- [x] Step 0's five answers are in section 7, and the throwaway is out of the tree.
- [x] For each of the seven functions: a percent-encoded letter in the path, the function's file name with `.js`, a capital letter in the path, and an `Authorization` header give 400, and no source is asked. Fails when: one of them gives 200.
- [x] `/api/xmr?_p=tip`, and `/api/xmr/tip` with a `path` or `_p` of the caller's own, give 400 or the plain answer from the edge, never a second question to a node. Section 7 says which.
- [x] Each parameter: capitals, a sign, a leading zero, a space, an empty value, one twice, one out of range and a changed order give 400, and no source is asked. Fails when: a value is clamped.
- [x] Weights: `/block/0<height>/weights` and a hash with one capital letter give 400, and no node is asked. `/tx/<id in capitals>` still answers.
- [x] Every address found in `app/src` and in the list for `v7` is plain. Fails when: a page's address is written in capitals or in another order on a broken copy.
- [x] The first answer to each plain address has today's bytes, status and `Cache-Control`, proven against the old functions on the same stubs.
- [x] Ten questions at once for one held address ask the store once, or CoinGecko or GitHub once. So do ten in a row inside its time. After it, one more.
- [x] An answer given again has the same bytes, and its `s-maxage` plus its age is never more than the first one's. Fails when: a full `s-maxage` is sent again.
- [x] A degraded answer is asked for again after its own short time. A function error is asked for again at once.
- [x] The jobs: with an answer held in the same process, a run of the recorder reads the store itself. Fails when: a held blob reaches `storeWrite`.
- [x] No more than 64 answers are held.
- [x] D's check turns red on a broken copy.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new value.
- [x] The section 6 commands exit 0.
- [x] Re-judged in a fresh context by `director-quality`: a plain address that is refused, one that is not plain and gets through, and a job that meets a held value. No finding of Medium or higher is left. A finding on what stays open goes to Aqua, not into the repo.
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

STATUS: PARTIAL. All of section 3 is built, and sixteen boxes are closed. The one about the preview stays open in two points that this session cannot reach, see UNVERIFIED below.
MODEL: the lead, `director-quality` for the review, and `devops-deployer` twice to read the preview, each on the model pinned for its seat in CLAUDE.md's lineup. The MODEL line of every return agreed with its pin. No fallback.
EFFORT: `director-quality` and `devops-deployer` as pinned in their agent files, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 18 boxes, 2 open. One is the box about the preview. The other asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result.
REVIEW: `director-quality` · fresh context yes · 3 rounds, APPROVE, APPROVE, APPROVE · Medium or higher 0 · Low 4, all closed · not reproduced 0. In each round it wrote its own probes: random and exhaustive spellings, the old functions against the new ones, many questions at once over local HTTP with sources that hang, and the jobs in one process with held answers.
SCENARIO-STATUS: none, normal mode
LOOP LOG:

*Base: `5e727cc` (`5e727cc9162c260440c41ac8fce3194e0ed31532`), `origin/main` with #267. Until the preview everything ran on stubs: no real node, store, CoinGecko or GitHub.*

- round 1 · APPROVE · nothing of Medium or higher, 2 Low, 1 note. No plain address was refused, nothing that is not plain got through, and no job met a held value.
  - Low L1 · `verify-addresses.mjs · plain addresses that nothing held` · the table was without some paths of `/api/xmr`, some ranges and some values of `n`, and nothing said what stands for a parameter that is left out. Nine broken copies got past every check. Reproduced. FIXED: all of them are in the table. It also says how often each source is asked, and it passes on the old functions too.
  - Low L2 · `verify-addresses.mjs · what its reader of app/src did not see` · a header, another method than GET, something done to an address after it was written, and a shown text that a page asks for. Six broken copies got past it. Reproduced. FIXED: a check for each.
  - Note · `coingecko.js · the last good answer in its last second` · right, but no check held it. One does now.
  - Then, on my own account: `/api/xmr/<path>` was plain only with the `path` that the platform adds by itself. `vercel.json` does not name that one, so an address is the same without it now.
- round 2 · APPROVE · only what had changed since round 1. 1 Low. L1 and L2 closed.
  - What it ran on the change of the check: 36,375 sequences of `_p`, `path` and other parameters. Nothing is taken now that was refused before, but for a request without the platform's `path`.
  - Low L3 · `verify-addresses.mjs · a right page turns it red` · the check that nothing is done to an address took an error text such as `new Error("/api/nodes is down")` for one. Reproduced, and other texts that name an address did the same. FIXED: a sentence that names an address is none itself.
- round 3 · APPROVE · only the fix of L3. 1 Low. L3 closed.
  - Low L4 · `verify-addresses.mjs · an address taken for a sentence` · after that fix, a page's address with a stray space inside it was taken for a sentence and not asked for, for example `ids=monero, bitcoin`. Reproduced, seven of nine such pages passed. FIXED with the reviewer's own line, which it had tried on 9 wrong and 13 right pages: what begins with an address and has a query is always an address. It asked for no further round if the line was taken as it stands, and it was. The comment above it is mine.
  - What the check still cannot tell: `/api/xmr/ti p` from a text such as "/api/nodes failed". And a text that names an address together with its query turns it red.

*Step 0. What the function gets behind the rewrite, read once each on the preview of the throwaway commit. All five were 200 and a MISS at the edge.*

| Typed | `req.url` | `req.query` |
|---|---|---|
| `/api/xmr/tip` | `/api/xmr/tip?_p=tip&path=tip` | `_p` tip, `path` tip |
| `/api/xmr/%74ip` | `/api/xmr/%74ip?_p=tip&path=tip` | the same |
| `/api/xmr/tip?_p=x` | `/api/xmr/tip?_p=tip&path=tip` | the same |
| `/api/xmr/tip?path=x` | `/api/xmr/tip?path=tip&_p=tip` | `path` tip, `_p` tip |
| `/api/xmr?_p=tip` | `/api/xmr?_p=tip` | `_p` tip |

So the typed path can be told from the plain one, and there was no reason to stop. The path stays as it was typed. The rewrite writes its `_p` over a `_p` of the caller's, and the platform adds the rest of the path once more as `path`, or writes it over the caller's `path` where that stands. The throwaway is out of the tree again (`58c32f4`).

*A `_p` or `path` of the caller's own.* `/api/xmr?_p=tip`: 400. `/api/xmr/tip?path=x`: 400. `/api/xmr/tip?_p=x`: the plain answer from the edge, and with a `path` behind that `_p` too. The platform writes over both, in the plain order, before the function or the edge sees them. Read on the preview of the code commit: `/api/xmr/network` was a MISS, `?_p=x` right after it a HIT with an age of 1 s, `?_p=x&path=y` a HIT with 2 s, and `?path=y&_p=x` a 400. So no second question reaches a node.

*The plain form of every address. A `?` or `&` part may be left out unless it says "always". What is left out has the value in brackets.*

| Address | Its parameters, in this order |
|---|---|
| `/api/xmr`, or `/api/xmr/` and `mempool`, `mempool/recent`, `mempool/projected`, `mempool/fees`, `mempool/queue`, `mempool/seat/<id>`, `fees`, `tip`, `blocks/tip`, `network`, `mining/pools`, `mining/pools/live`, `block_intervals`, `emission`, `stale`, `health` | none |
| `/api/xmr/blocks` | `limit` 1 to 100 (22) |
| `/api/xmr/network/hashrate`, `/api/xmr/network/difficulty` | `range` `1h`, `6h`, `12h` or `1d` (`1d`) |
| `/api/xmr/tx/<id>`, `/api/xmr/decoys/<id>`, `/api/xmr/block/<height or hash>` | none |
| `/api/xmr/block/<height or hash>/txs` | `page` from 0 (0), `limit` 1 to 100 (25) |
| `/api/xmr/block/<height or hash>/weights` | none, and the hash in small letters |
| `/api/feeds` | `src` (`getmonero`), then what that `src` takes |
| … `src=getmonero`, `mrl` | `n` 1 to 20 (5) |
| … `src=commits`, `pulls` | `n` 1 to 20 (12) |
| … `src=ghrepo` | `repo`, always, as `GH_ALLOWED` spells it |
| … `src=x` | `handle` `monero` or `moneroresearchl` (both), `n` 1 to 30 (10) |
| … `src=xavatar` | `handle`, always |
| … `src=poolrecord` | `res` `1m` or `10m` (`1m`) |
| … `src=codebase`, `chainrecord`, `blockrecord`, `blockfees`, `blockattr` | none |
| `/api/releases` | `src` `ledger` (`ledger`) |
| `/api/coingecko` | always one of the five: `path=simple/price&ids=monero,bitcoin&vs_currencies=usd&include_24hr_change=true` · `path=coins/monero/ohlc&vs_currency=usd&days=30` · `path=coins/monero/market_chart&vs_currency=<usd or btc>&days=<90 or 365>` · `path=coins/monero/tickers` |
| `/api/markets` | `days` 7, 30, 90 or 365 (30) |
| `/api/nodes`, `/api/status` | none |

A height and a number are written as they are printed. An id or a hash may have capitals, but not before `/weights`.

*What a caller gets for another way to write one.*

| Request | Answer |
|---|---|
| a letter of the path percent-encoded, the function's file name with `.js`, a capital letter or a slash too many in the path, an `Authorization` header | 400 `unknown address` |
| a parameter in capitals, with a sign, a leading zero or a space, empty, not printed like that (`5.0`, `5e0`, `0x5`), twice, out of its turn, out of its range | 400 `unknown address` |
| a parameter or a value that no address has | 400 with the word that the function had until now: `unknown parameter`, `unknown src`, `invalid repo`, `unknown handle`, `unknown res`, `unsupported query` |
| `/api/xmr/block/0<height>`, with `/txs` and `/weights` too | 400 `unknown address` |
| `/api/xmr/tx/<no id>`, `/decoys/<no id>` | 400 as before |
| `/api/xmr/block/<no height and no hash>`, `/api/xmr/<something else>` | 404 as before |

None of these asks anybody, and each has `no-store`.

*What is held, by the copy of the server that made it.*

| Answers of | For how long | Given again |
|---|---|---|
| `feeds.js`, `releases.js` | as long as their own `s-maxage` says, a degraded one too: 30 s to 24 h | the same status, headers and bytes, with what is left of the `s-maxage` |
| `coingecko.js` | the `s-maxage` of the tier: 300 s for the price, 900 s for the tickers, 3,600 s for the rest | the same bytes, with what is left of the `s-maxage` and of the `max-age` |

Those who ask while the first is being answered wait for it. With less than one second left it is asked for anew. Some answers take two questions, as before: `ghrepo` two to GitHub, `blockrecord` and `blockattr` two reads of the store. Ten at once make two there, not twenty.

*The first answer, the old functions against the new ones, on the same stubs.* 340 plain addresses in 23 cases each: everything there, another method, and the store, a node, CoinGecko or GitHub refusing, silent, empty or sending something broken. Of the 7,820 answers not one differs in its status, its headers and their order, its bytes, or in who was asked for what. Three copies with one small change each differed in 837, 20 and 26.

*Other ways to write an address, by chance.* 293,000 random spellings through the real functions. Nothing that is not plain got through, and no refusal asked anybody. In 14 of them my generator had judged wrongly what is plain. All 14 were read.

*The pages, in a local Chromium: the built site with the real functions on the same stubs behind it.* `main`: every route, all ten views of the mempool, the ranges of `/live/markets`, and the search by height, hash and id. `v7`, built from its own head: its pages, and its new mempool page with every control and a search. Together they asked for 39 addresses, every id, hash and height counted as one. Each was plain and none had an `Authorization` header. The only answer that was not a 200 is as today: the search tries a block's hash as a transaction too, and that is a 404.

*Section 6.* Once, on the tree of the code commit: `npm run typecheck`, `npm run build`, `npm run verify:static`, `npm run verify:bundle` and the 18 gates in `api/_tests/`. Every one exits 0. With the stamp in place `typecheck` and `verify:static` ran again, because a static gate reads the version number and the log.

*The preview of the code commit.* 23 Dec, 18:45 to 18:57 UTC, 85 single requests through the Vercel tool, the only way from this session to a preview.

| Asked for | Answer |
|---|---|
| the 39 addresses that the pages of `main` and `v7` ask for, the 7 that only the source of `main` names (`/api/markets`, `/api/feeds` and other short forms, `src=pulls&n=12`), and 3 more of the list for `v7` (`/block/<height>/weights`, `chainrecord`, `poolrecord&res=1m`) | 200, all 49 |
| `/api/xmr/%74ip`, `/api/%6Eodes`, `/api/feeds.js`, `/api/xmr/Tip` | 400 `unknown address` |
| `/api/feeds?` with `src=MRL&n=6`, `src=mrl&n=%2B6`, `src=mrl&n=06`, `src=mrl&n=%206`, `src=mrl&n=21` and `n=6&src=mrl` · `/api/markets?days=` · `/api/markets?days=30&days=30` · `/api/xmr/network/difficulty?range=7d` | 400 `unknown address` |
| `/api/xmr/block/0<height>/weights`, and `/weights` after a hash with one capital letter | 400 `unknown address` |
| `/api/xmr?_p=tip` · `/api/xmr/tip?path=x` · `/api/xmr/fees?path=fees` · `/api/xmr/fees?path=x&path=y` · `/api/xmr/network?path=y&_p=x` | 400 `unknown address` |
| `/api/status?x=1` | 400 `unknown parameter` |
| `/api/Nodes` | 404 from the platform, which has no function of that name. The preview of #267 says the same |

Each 400 had `no-store`.

- **Some of these answers said `unavailable`,** and all of them come from GitHub. At 18:48 it was `mrl` and the nine repositories. The preview of #267, the old code, said the same at 18:50 for the two that I asked it for. `Cuprate/cuprate` was live here at 18:54 and `mrl` at 18:57. `pulls` said it at 18:57, and so did `main`'s own deployment. The code that asks GitHub is unchanged.
- **A held answer, seen there.** `/api/feeds?src=getmonero`, and nine seconds later `/api/feeds`. For the edge these are two addresses, so both were a MISS. For the function they are one question: the second answer had the first one's bytes, with its `fetchedAt` of 18:53:59.
- **The seven pages.** The preview's HTML is the local build's, byte for byte. Only `/` has one more script at its end, Vercel's own toolbar. The script and style files have the same names, which are made from their contents. In a local Chromium, with the preview's own answers behind it, this build asked for 32 addresses, all of them among the 49. No request failed and no page had an error.

UNVERIFIED on the preview, and so its box stays open and the title says PARTIAL:

- **An `Authorization` header.** The tool cannot send one. On the stubs all seven functions refuse it, a real one over local HTTP gave 400 too, and nobody was asked. The jobs under `api/cron/` read the same header on the same platform, so it does reach a function.
- **A browser on the preview itself.** This container cannot open it.
- Both take a minute in a browser that is logged in to Vercel. Open the seven pages, and in the console of one of them `fetch('/api/nodes', { headers: { Authorization: 'x' } }).then((r) => r.status)` has to give 400.

*The `verify` skill, local part.* 1440 px, the default theme, the build of the code commit.

- The real functions over local HTTP, on the stubs: 7 plain addresses 200, 7 others 400 without a question to anybody. Ten questions at once for `chainrecord` made one read of the store, and all ten got the same bytes.
- Every source down: each answer is the old code's, with its short time, and what was still held was given without a question.
- The seven pages, a transaction with its rings, and the search by height, by hash, and by hash and id in capitals, in Chromium with these functions behind them: 34 addresses, all 200, no page error.
- Not run: 390 and 768 px, the two other themes, and motion, because no page changed.

*New assertions, and for each a broken copy that failed it.* Each copy had one change and stood outside the repo.

```
verify-addresses.mjs: 52 assertions, 115 broken copies
feeds: each plain address answers, with its Cache-Control, and asks whom it should, as often as it should <- feeds: another edge time
releases: each plain address answers, with its Cache-Control, and asks whom it should, as often as it should <- releases: another edge time
coingecko: each plain address answers, with its Cache-Control, and asks whom it should, as often as it should <- coingecko: another edge time
markets: each plain address answers, with its Cache-Control, and asks whom it should, as often as it should <- markets: 365 is refused
nodes: each plain address answers, with its Cache-Control, and asks whom it should, as often as it should <- nodes: another edge time
status: each plain address answers, with its Cache-Control, and asks whom it should, as often as it should <- status: it may be kept
xmr: each plain address answers, with its Cache-Control, and asks whom it should, as often as it should <- xmr: a hash in capitals is refused everywhere
a parameter that is left out has the value that it always had <- getmonero without n is 20
a percent-encoded letter in the path <- the path is decoded first
the name of the function's file <- the file name is taken for the path
a capital letter in the path <- xmr: an endpoint in other letters is 404 again
a slash too many <- slashes are tidied up
an Authorization header, whatever its case and even an empty one <- Authorization is seen in small letters only
a request that does not say where it went <- no url is taken for the plain address
any other header changes nothing <- cookies are refused as well
a `_p` or `path` of the caller, or an echo of the rewrite that is not there, or not the path <- the echo may come in the other order
the plain address is the same when the platform does not add its `path` <- the platform has to add its path
a parameter in capitals, or its name <- words match in any case
a parameter with a sign <- numbers are only read
a parameter with a leading zero <- numbers are only read
a parameter with a space <- spaces are cut off
a parameter without a text <- an empty text is the default
a parameter as a number that is not printed like that <- numbers are only read
a parameter there twice <- a parameter may be there twice
a parameter in another order <- any order is good
a parameter out of its range or list <- numbers are clamped
a parameter that this address does not have <- parameters of other addresses are passed over
a parameter that has to be there <- feeds: a repo that is left out is the first one
a block's height with a leading zero or a sign, and before /weights a hash with a capital letter <- heights are not looked at
what says more stays: its text, never kept, nobody asked, and nothing of what was typed is in it <- releases: the refusal repeats the src
ten at once ask as often as one does, and ten in a row inside its time ask nobody <- coingecko: nobody waits
the same bytes, and the same headers but for the time that is left <- the bytes are held as text
its s-maxage is what is left: with its age never more than the first one's, and never under 1 <- the whole time is sent again
after its time it is asked for once more, and that one has its whole time again <- coingecko: another edge time
a browser's own time runs down with it, and not below 0 <- coingecko: the browser gets its whole time again
each question gets its own answer, also when others are asked at the same time <- feeds: one answer for all with the same src
a degraded answer is held for its own short time, with its status, and asked for again after it <- the status is not held
when CoinGecko fails ten at once ask once, nothing is held, and the next one asks again <- coingecko: nobody waits
when CoinGecko fails and the last good answer has just run out, it is given as before, marked as stale, until it is five minutes old <- coingecko: when it fails after its time nothing is given
an error of the function itself is not held: the next one asks again at once <- an error stays
an answer without an `s-maxage`, or with 0, is not held <- what says no time is held for a minute
of 65 answers the last 64 are held, and the oldest is gone <- there is no limit
when the clock was put back nobody can say how old it is, and it is asked for again <- the clock may go back
a held answer is for a GET of its plain address only <- releases: a held answer for any method
with an answer held in the same process the recorder reads the store itself, once, and writes every minute back <- storeRead holds what it read
app/src: all that stands in an address can be read, or is named in RUNTIME <- app: an address with something that nobody can read
app/src: an address is asked for as it is written, and nothing is done to it before <- app: a query that is added with concat
app/src: no request has an `Authorization` header, or another method than GET <- app: a request with an Authorization header
app/src: its addresses begin with /api/, and all seven functions are among them <- app: an address with a host before it
app/src: each of its 43 addresses is answered <- app: an address in capitals
v7: each of the 12 addresses of its pages is answered <- v7: an address of its pages is refused
the addresses that /api/feeds?src=x gives out are answered <- feeds: x gives out an avatar in capitals

verify-tx-parse.mjs, D: 6 checks, 1 broken copy
34e block/3828631: a block whose height is text is no "no" → 503 <- a height that is text counts
34e block/3828631: and after a block whose height is text the next node is asked → 200 <- a height that is text counts
34e block/<hash>: a block whose height is text is no "no" → 503 <- a height that is text counts
34e block/<hash>: and after a block whose height is text the next node is asked → 200 <- a height that is text counts
34e block/3828631/txs: a block whose height is text is no "no" → 503 <- a height that is text counts
34e block/3828631/txs: and after a block whose height is text the next node is asked → 200 <- a height that is text counts
```

*The edited assertions that ask for something else now, the same way.*

```
verify-tx-parse.mjs
xmr rewrite echo multi-segment array path:["block","3828631","txs"], which the platform does not write → 400 { error: "unknown address" } (0 fetches) <- any `path` at the end is taken off
xmr rewrite echo raw-URL "/api/xmr?_p=tip&path=tip" → 400 { error: "unknown address" } (0 fetches) <- `_p` of the caller is the path

verify-markets.mjs
parseDays("31") -> undefined (not one of the four, refused) <- the nearest range
parseDays("") -> undefined (refused) <- the nearest range
parseDays("abc") -> undefined (refused) <- the nearest range
parseDays("1000") -> undefined (refused, not clamped) <- the nearest range
coingecko OHLC named query passes in the pages' key order, and in another it is refused <- any order is good

verify-releases-pipe.mjs
400 names no source: not the served one, and not what was typed <- the refusal repeats the src
```

*Edited assertions, old and new. With the check in place and the tests as they were, 11 of the 17 were red.*

| Test | Old | New |
|---|---|---|
| `verify-markets.mjs` | `parseDays("31") -> 30 (nearest allowed)` | `parseDays("31") -> undefined (not one of the four, refused)` |
| | `parseDays("") -> 30 (default)` | `parseDays("") -> undefined (refused)` |
| | `parseDays("abc") -> 30 (unparseable, never 400)` | `parseDays("abc") -> undefined (refused)` |
| | `parseDays("1000") -> 365 (clamped to nearest, not rejected)` | `parseDays("1000") -> undefined (refused, not clamped)` |
| | `coingecko OHLC named query passes and normalises key order`: both orders 200, two fetches of one URL | `coingecko OHLC named query passes in the pages' key order, and in another it is refused`: 200 with one fetch, and 400 `unknown address` without one |
| `verify-releases-pipe.mjs` | `400 echoes the REQUESTED src, not the served one`: `source` is `getmonero` | `400 names no source: not the served one, and not what was typed`: `source` is `null` |
| `verify-weights.mjs` | `by hash, in capitals too: the same`, asked in capitals | `by hash: the same`, asked in small letters |
| `verify-x.mjs` | `src=x&handle=MoneroResearchL filters to that one account` | `src=x&handle=moneroresearchl filters to that one account` |
| | `src=x lowercase handle=moneroresearchl works and n respected (1..30, default 10)` | `src=x handle and n together, and n respected (1..30, default 10)` |
| | `src=xavatar&handle=MoneroResearchL` in one request | `src=xavatar&handle=moneroresearchl` |
| `verify-tx-parse.mjs` | `xmr rewrite echo multi-segment array path:["block","3828631","txs"] passes query-key check` | `… which the platform does not write → 400 { error: "unknown address" } (0 fetches)` |
| | `xmr rewrite echo raw-URL "/api/xmr?_p=tip&path=tip" passes query-key check` | `… → 400 { error: "unknown address" } (0 fetches)` |
| | five more echoes `pass`: not a 400 `unknown parameter` | not a 400 at all |

*Requests that only got a plain address, with the assertion as it was.* `verify-cors.mjs`: `url: '/api/test'` is each function's own address. `verify-queue.mjs`: `/api/xmr?_p=mempool/…` is `/api/xmr/mempool/…`, 14 times. `verify-tx-parse.mjs`: the same twice, for `tx/not-a-txid` and `secret-probe-path`. `verify-feeds.mjs`, `verify-releases-pipe.mjs`, `verify-markets.mjs`: a request without a `url` gets the one that its query makes. `verify-queue.mjs`, `verify-weights.mjs`, `verify-tx-parse.mjs`: the helper adds `_p` and `path` where the platform does.

*Held answers in the tests.* `verify-codebase.mjs`, `verify-feeds.mjs`, `verify-poolclaims.mjs`, `verify-record.mjs`, `verify-releases-pipe.mjs` and `verify-x.mjs` ask one address many times with another store behind it. Their helper clears what is held before each call, so each still sees the answer that it is about.

DECISIONS:
- **2026-12-23, ruled by Aqua: the two open checks are L2's.** That is an `Authorization` header sent to a deployment, which has to give 400, and the seven pages in a browser. It covers these two checks and nothing else, and the box stays open until they are made.
- **What is refused says what it said, and the new refusals say `unknown address`.** A parameter or value that no address has keeps its text from before. What was clamped, tidied up or replaced by a default says `unknown address`.
- **Every 400 has `no-store`.** Until now most had no `Cache-Control` at all, and that of `releases.js` could be kept for 30 s.
- **The check stands before everything else,** before the answer to `OPTIONS` and to a wrong method too. On a plain address both are as before.
- **An address that spells out a default is plain,** because the pages send some: `src=ledger`, `n=5`, `range=1d`, `days=30`. In `feeds.js` and `releases.js` it shares one held answer with the short form. The short forms of `/api/xmr` stay as well: `/api/xmr` and `mempool`, `fees` and `mempool/fees`, `tip` and `blocks/tip`.
- **A height without leading zeros on all three block addresses,** not only on `/weights`.
- **CoinGecko's `max-age` runs down with the `s-maxage`,** so that a browser does not keep an answer longer than it could before either.
- **Those who wait for a first question that fails get its failure too.** Nothing is held then, and the next one asks again.
LEDGER-LINE: none
INFERRED:
- `src`, `n` and so on may be left out, and each has the default that it had.
- `releases.js` has `source: null` in its 400 for an unknown `src`. It used to repeat the text. The pin says that no answer names a caller's text back.
- The `txid` in the answers of `/tx/<id>` and `/decoys/<id>` stays: it is part of today's bytes.
- `/api/xmr/<a name in capitals>` is 400 and not 404, because the box asks it of all seven functions. A name that does not exist in small letters is 404 as before.
SCOPE SWEEP:
- Nothing under `api/cron/` and no other shared module loads `_query.js` or `_held.js`. `storeRead` is unchanged.
- `app/scripts/verify-all.mjs` names some of the gates in `api/_tests/` by hand. The newer ones are not in it, and this one is not either. CI and section 6 run all of them.
- CLAUDE.md's count of the gates was out of date before this change and is one more behind now.
- No page, README or public file names an address that is refused now.

DISCLOSED:
- **Requests to deployments,** all of them single reads: 7 to the preview of the throwaway commit, two of them only to see how the platform writes a query anew; 85 to the preview of the code commit; 6 to the preview of #267; 3 to production's own address, `/api/xmr/tip`, one repository and `pulls`. Two readers and the lead worked side by side, so a few went out at the same moment. They all went through the Vercel tool, which makes a share link for a deployment by itself. It ends within a day.
- **One more was tried and not sent:** an address with a user name in it, so that the tool would send an `Authorization` header. The tool takes no such address.
- **A step 0 commit and its revert stand in the branch.** They change nothing together.
- **Helpers of the edited tests were changed too,** see the list above. A helper now gives a request the address that a page would send, or clears the held answers before a call. No assertion was taken out.
- **The new test reads `app/src` with the TypeScript parser** from `app/node_modules`. It is a devDependency of `app/` already, and the CI step runs after `npm ci`.
- **The browser gates did not run here.** CI runs them.

PR: https://github.com/aqua-019/satoshis-vision-v1/pull/268

## 8 · FEEDBACK (L2 to L3, read first)

**L2 RESOLUTION · round 1 · to -34 (#267)**

- **VERIFY:** MATCHES section 7. Live since 23 Dec, 16:23 UTC, as `5e727cc`. L2 reckoned the weights of 12 blocks on the preview and three on production by its own formula: every transaction equal, every sum exact. 740 of 740 payouts of a P2Pool block add up to its reward. Nine kinds of failing nodes on six addresses gave the right word. 8,000 runs of the first times against a model of L2's own: no difference. The recorder lost no minute at the deploy.
- **ANSWERS.** Its proposal for the ledger, 404 only on a node's word, goes to Aqua with the next ledger lines. Of its three open guards the first is D here. The two others stay.
- **FOLDS.** None.
- **NEXT** on `main`: how the pool is read. Every read asks for every transaction again.
