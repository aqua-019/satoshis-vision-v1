---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-33
branch: claude/dazzling-hopper-4o8r91
base: main
status: done
archived: false
mode: normal
outcome: "For about nine in ten blocks the site's data says which pool mined them, and whether that is proven or only claimed by the pool."
written_by: cowork
owner: claude-code
---

# HANDOFF — who mined it: pool block lists and a real P2Pool proof

Base: `origin/main` with handoff -30 merged. Check it first: `git fetch origin`, then `handoffs/HANDOFF-XMRIRISH-20261222-30.md` must be on `origin/main` with `status: done`. If it is not, STOP and tell Aqua. Put the session's assigned branch on that commit, name the commit in section 7, and write this file to `handoffs/HANDOFF-XMRIRISH-20261222-33.md`. The pull request goes into `main`.

One writing worker is enough. Server code only: no page changes. The V7 mempool page will read the result later.

## 1 · GOAL

- Blocks of pools that publish no view key get a name, from the block lists those pools publish, matched by block hash.
- A name from a list is a claim. It is never mixed up with a proof: not in the store, not in the feed, not in a count.
- P2Pool blocks are proven, where today they are only recognised by their shape.
- When a list fails or goes silent, the feed says so.

## 2 · CONTEXT

Measured by L2 on 22 Dec on `main` at `1befb3e`, on production's own feed and on the public lists. Re-measure a line number before relying on it.

**Where we are.** Of the last 240 blocks (3,833,388 to 3,833,627) our record names 120: 109 proven by view key and 11 by P2Pool's shape. The other 120 have no name, because their pools publish no view key.

**What the lists add,** matched against the same 240 blocks by hash:

| Source | Address | Blocks | Shape of an entry |
|---|---|---|---|
| Kryptex | `https://pool.kryptex.com/xmr/api/v1/pool/stats` | 43 | `last_blocks_found[]`: `height`, `hash`. The last 100, both of its modes |
| Nanopool | `https://api.nanopool.org/v1/xmr/pool/blocks/0/50` | 43 | `data[]`: `block_number`, `hash` |
| C3Pool | `https://api.c3pool.org/pool/blocks?limit=30` | 11 | `[]`: `height`, `hash` |
| SkyPool | `https://api.skypool.xyz/pool/blocks?limit=30&page=0` | 4 | `[]`: `height`, `hash` |
| HeroMiners | `https://monero.herominers.com/api/get_blocks?height=99999999` | 1 | flat: `"hash:time:…"`, `"height"`, in pairs |

- **102 of the 120 get a name, and 18 stay without one.** No block was in two lists.
- Where a list and our record both name a block, they agree: 60 of 60 for SupportXMR, HashVault and MoneroOcean, 11 of 11 for P2Pool.
- **Match by hash, never by height.** HashVault's list holds a block at a height where the chain has another one. By height it would have named the wrong pool.
- Kryptex lists a fresh block with an empty hash until it is confirmed.
- Every answer was 3 to 14 KB, came within 2.4 s and without a redirect.
- Lists are late. Another tracker measures, over seven days: C3Pool and Nanopool 3 minutes, SkyPool 6, Kryptex 17 (one in ten after more than nine hours), HeroMiners two hours.

**P2Pool.** Its observers publish, for each block, the private key of the coinbase transaction and the root of the side chain's state: `https://p2pool.observer/api/found_blocks?limit=20`, and the same on `mini.` and `nano.`. An entry's `main_block` holds `id` (the block hash), `height`, `coinbase_private_key` and `root_hash`. A block is P2Pool's when that key times G is the public key in the block's own coinbase, and the merge-mining tag ends in that root. Only the builder of the block can know the key. L2 checked 23 blocks from all three with `api/_viewkey.js` as it is: 23 of 23 fit on both counts, a changed key fitted none, 0.9 ms each. Shape alone can be wrong: the project below found three blocks with that shape that no public side chain had built.

**Where the method comes from:** `github.com/nowi333/monerometrics` (MIT). L2 read it and compared 240 blocks: no block has a different pool there. Take the method, not the code; ours is its own. If a line is copied after all, its notice comes along.

**What exists here:** `api/_viewkey.js` (`scalarMultBase`, `scalarFromBytesLE`, `encodePoint`, `parseExtra`), the attribution rows in `api/_record-core.js:1105-1330`, the part that writes them in `api/cron/record.js:926-1025`, the feed at `api/feeds.js:992`. The rows are nine columns, 240 blocks, and are never judged again. They hold no block hash.

**The store** is on the free plan: 500,000 commands and 10 GB a month, of which the recorder uses about 5.7 GB.

## 3 · SCOPE

**IN**

**A. The ledger.** Add to `handoffs/PLANNING-LEDGER.md`:

```
- I-10 · 2026-12-22 · A pool named only by its own block list is never shown, stored or counted as proven · source Aqua, 2026-12-22
- R-12 · 2026-12-22 · The server may read the public block lists of pools and of P2Pool's observers, at most every five minutes. A visitor's browser never does · source Aqua, 2026-12-22
```

**B. The list of lists.** `api/_pool-lists.js`: a frozen data module like `_pool-keys.js`. For each of the five: id, name, site, address, format. The three P2Pool observers stand apart. A pool with a view key is not in it: its proof is better.

**C. A job of its own,** `api/cron/poolclaims.js`, every five minutes, off the minute of the other jobs, guarded by `CRON_SECRET` like them, 30 s at most. It is the only reader of the lists and the only writer of one new blob, `xmri:record:blockclaims:v1`. The recorder and its blobs are not touched. One run:
1. Reads the attribution rows and its own blob. The heights of the attribution rows are its window: 240 blocks.
2. Asks a node once for the headers it has no hash for, and for the newest ten again. A height whose hash changed starts over.
3. Reads the five lists side by side: 8 s each, 256 KB at most, no redirect followed, `User-Agent: xmr.irish`. An entry counts only with a whole-number height and 64 hex characters.
4. Only when a P2Pool-shaped block in the window is not proven yet: reads the three observers, then asks the node for those blocks, ten a run at most, and proves them.
5. Writes only when a row or a source changed.

**D. A row:** `[height, hash16, pool, how, at]`. `hash16` is the first 16 characters of the hash, `how` is `list`, `sidechain`, `disputed` or `null`, `at` when the job first knew.
- The order of evidence: view key, side chain, list, shape. A weaker one never replaces a stronger one.
- `disputed`, with no pool: two lists claim the block, or a list claims one that is proven for, or shaped like, another.
- A claim stays when the block drops off the pool's list. It goes when the chain has another hash at that height.

**E. The feed.** `/api/feeds?src=blockattr` gets one more key, `claims`: `{ status, updatedAt, rule, fields, rows, pools, sources, summary }`. Everything it has today stays byte for byte.
- `rule` says in plain sentences what each `how` means and that a list is the pool's own word.
- `sources`: per list and observer the time of its last good answer, how many blocks it listed, and `ok` for the last run.
- `summary`: proven by view key, proven by side chain, claimed by a list, by shape only, disputed, without a name. They add up to the blocks.
- When the new blob cannot be read, `claims` is `{ status: "unavailable" }` with empty rows, and the rest of the answer is as today.

**F. Lasting tests** in `api/_tests/verify-record.mjs`, or in one new file `api/_tests/verify-poolclaims.mjs` with its own step in `.github/workflows/ci.yml`, beside the others. All stubbed.

**OUT:** any page, including the sources page (it follows with the V7 release) · judging old attribution rows again or raising 240 · Kryptex's fingerprint in the coinbase · a pool's share over days · other pools, MoneroHash among them (one block in seven days) · reading a list to check a pool we can prove · `api/xmr.js` and the pool read.

**CITES:** I-01, I-10, R-01, R-02, R-03, R-04, R-06, R-07, R-08, R-12.

**PINS:** `verify-record` AT1 to AT18: the nine columns, the rule's four lines, the registry, and that no key's value is in an answer. AT16 names the exact keys of the feed and AT16 or AT17 counts one store read; both change by the new key and its one read, and by nothing else. `verify-nodes` counts the files that use the node list. The gates that read `vercel.json`. List each edited assertion in section 7 with its old and new value.

**KNOWN LIMITS,** for the pull request:
- A list is the pool's word. A pool that lied about a block nobody else claims would be named, marked as a claim.
- A name can come minutes to hours after the block. A block that a pool lists more than about eight hours late stays without one.
- About 18 of 240 blocks have no name: solo miners, and pools that publish nothing.
- When a pool changes its format, its new blocks have no name until the code follows. The feed shows the source as failing.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**For this change.**

- **P2Pool's published coinbase keys are private keys, so I-01 covers them.** They are used in memory and forgotten: never in the repo, a fixture, the store, a log line, an error or an answer. The feed says `sidechain`, not the key. Tests make their own from made-up numbers while they run.
- No answer of a list is logged or stored beyond height, hash and pool. Text from a list never reaches the feed: names come from `_pool-lists.js`.
- No real list, node or store in a test. The entry formats in section 2 are the fixtures' model, with made-up hashes.
- One list that is slow, huge, broken or gone costs its own blocks only. The job answers 200 when at least one source answered, and says which did not.
- Under 30,000 store commands and 0.5 GB a month for the job, worked out in section 7.
- No new dependency. The size ceilings of the site cannot move: no file under `app/src` changes except the version stamp.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] Each of the five formats, from a stub as in section 2, names its blocks by hash. Fails when: an entry with the right height and another hash names a block, or an empty hash does.
- [x] A P2Pool-shaped block is `sidechain` only when the key, the root and the block hash all fit. Fails when: any one of the three is changed and it still passes, or the shape alone is enough.
- [x] No weaker evidence replaces a stronger one, in any order of arrival, and two claims on one block give `disputed` without a pool. Fails when: a list renames a block that a view key proved.
- [x] A height whose hash changes loses its claim, and a claim outlives its place on the pool's list.
- [x] A list that times out, answers 500, sends 300 KB, HTML, a redirect or a changed format costs only its own blocks, and `sources` shows it. Fails when: the run ends, or an old claim is lost.
- [x] A run with nothing new writes nothing, and the observers are read only while a P2Pool-shaped block is unproven. Fails when: the call list shows otherwise.
- [x] The feed without the new blob is today's answer plus `claims` as unavailable, and with it the old keys are byte for byte the same. Fails when: a reader of today's feed sees a difference.
- [x] The numbers in `summary` add up to the blocks, and claimed ones are in no count of proven ones.
- [x] No private key is in the store, the feed, a log line or the repo: a test puts a made-up one through the job and searches everything it wrote. Fails when: it is found, in hex or in part.
- [x] A request without the cron's secret is refused before any read.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new value.
- [x] The section 6 commands exit 0.
- [x] Re-judged in a fresh context by `director-quality`: the order of evidence, the key rule, and what a hostile list could do. No finding of Medium or higher is left.
- [x] The two ledger lines are in, and `api/feeds.js` and the new files say in their head comments what they do and what it costs.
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

The browser gates are left to CI. The `verify` skill has no page to run on: no surface changes.

## 7 · REPORT

STATUS: DONE
MODEL: the lead and `director-quality`, each on the model pinned for its seat in CLAUDE.md's lineup. The reviewer's own MODEL line agreed with its pin. No fallback, and no other seat was called.
EFFORT: `director-quality` as pinned in its agent file, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: a green CI on the commit that holds this report cannot be ticked in that commit. The pull request carries the result. No try of 3 was used.
REVIEW: `director-quality` · fresh context yes · 3 rounds, FAIL, PASS, PASS · Medium 1, closed · Low 7: 6 closed, two of them with a rest that is named in the known limits below (a slow node, more than ten blocks replaced), and 1 disclosed (R2-2) · 2 more with low confidence, both among the known limits · not reproduced 0. It wrote its own probes, among them ten key leaks, random run orders, spoiled proofs and hostile sources over real local sockets, and reran every broken copy.
SCENARIO-STATUS: none, normal mode
LOOP LOG:

*Base: `00e6ce8`, `origin/main` with #262, where handoff -30 is `status: done`. Everything ran on stubs: no pool list, observer, node or store was contacted.*

- round 1 · FAIL · 1 Medium, 5 Low, 2 Low with low confidence. The job itself was found sound on the order of evidence, the proof and the keys; the Medium was in the new gate.
  - Medium M1 · `verify-poolclaims.mjs · key search incomplete` · C20 watched three methods of the console and searched for keys in hex only. Reproduced: ten one-line leaks stayed green. FIXED: it reads everything a run prints, whatever printed it, and holds every stored body, answer and line to one fixed form.
  - Low L1 · `poolclaims.js · proof starvation` · ten wrong entries for older blocks held back a right proof. Reproduced: not proven in 20 runs. FIXED: the proofs take turns, and the turns do not depend on what is listed.
  - Low L2 · `_claims-core.js · rule sentence, depth` · a block replaced during a spell without a node kept its old name. Reproduced. FIXED for the ten blocks the brief names; the rule sentence says what happens beyond that.
  - Low L3, L5 · `poolclaims.js · 19 s sentence` and `comments · literal truth` · four comments said more than the code does. FIXED.
  - Low L4 · `verify-poolclaims.mjs · near-miss values` · values that differ in one character, and lists that wait for the node, had no check. FIXED: two checks in C4, one in C12.
  - Low confidence · `attribution without hash` and `stopped job looks live` · both among the known limits below.
- round 2 · PASS · nothing of Medium or higher. Three Low, two of them narrower forms of round 1's.
  - Low R2-1 · `poolclaims.js · proof starvation` · with a node too slow for ten questions a run, and an unlucky number of blocks waiting, such as 10 or 20, a right proof can still wait. Reproduced: 5 of 10 places at 4 s a question. The head comment now names that condition; the order was left as it is.
  - Low R2-2 · `verify-poolclaims.mjs · key search incomplete` · two gaps that take deliberate code. DISCLOSED.
  - Low R2-3 · `verify-poolclaims.mjs · timing` · C7 could turn red, never green, when the process stood still for about 130 ms. Reproduced: 6 of 200 runs under heavy load, and every run with a forced stall of 130 ms or more. FIXED: 0 of 200, and none with stalls up to 900 ms.
- round 3 · PASS · only the lines changed since round 2, and nothing new. The order in C7 is now certain with Node 22 and 24 as they keep their timers: on the reviewer's runs of Node's own timer code under a fake clock, 26,983 of 253,092 orders were wrong before and none of 207,504 now. C7 still fails when the 8 s limit does not hold, in five broken ways. The new sentence in the head comment holds at P2Pool's present share of about 4.6% of the blocks, and in the reviewer's model up to 30%. Left and accepted: R2-2, the depth of ten, the slow node and the two of low confidence.

*What a caller gets. The real job and feed behind a local HTTP server, with a stubbed store, node and lists.*

| Request | Answer |
|---|---|
| feed, before the job ever ran | 200, today's rows, `claims.status` "unavailable" |
| job without the secret | 401, nothing read |
| job, one list good and four sending a web page | 200, one block named, the four listed as failed |
| feed after it | 200, that name as `list`, four sources with `ok: false`, the summary adds up |
| feed with an unknown parameter | 400, as before |
| job with every list down | 500 "no source answered"; the name stays |
| job with the store down | 500 "store read failed", nothing asked |
| feed with the store down | 200, "unavailable", cached for 30 s |
| job, eleven wrong entries of one observer before a right one of another | the right one is proven, here in the first run; the code before review round 1 did not prove it in two |
| job, a block replaced while no node answered and 25 more came | its row starts over with the first answer; before review round 1 it kept the old name |

*The old feed against the new one on the same stubbed store, seven states of the two blobs:* the old answer is the first part of the new one, byte for byte, in all seven. The cache header is the same in five. The two others are a claims blob that cannot be read or has the wrong shape: the header there is `s-maxage=30`, so that the names are back soon. The five other store feeds are the same in body and headers.

*What the job costs.*

| | Largest | With the mix of section 2 |
|---|---|---|
| Runs in 31 days | 8,928 | 8,928 |
| Store commands a run | 2 reads, 1 write | the same, no write when nothing is new |
| Store commands a month | 26,784 | under 26,784 |
| Attribution blob / claims blob | 11,575 / 15,144 bytes | 10,942 / 12,653 bytes |
| Store traffic a month | 0.374 GB | 0.324 GB |

*Every address the job can ask, and when.*

- The store, first in each run: `xmri:record:blockattr:v1` and `xmri:record:blockclaims:v1`, one read each. Last: one write of the second, only when a row or a source changed.
- The site's own list of nodes, through the caller the recorder uses: one `get_block_headers_range` a run. One `get_block` for a block of P2Pool's form that is not proven and that an observer lists, ten a run at most. When a node does not answer, that caller asks the next one.
- In every run, at minutes 3, 8, 13 and so on: `https://pool.kryptex.com/xmr/api/v1/pool/stats`, `https://api.nanopool.org/v1/xmr/pool/blocks/0/50`, `https://api.c3pool.org/pool/blocks?limit=30`, `https://api.skypool.xyz/pool/blocks?limit=30&page=0`, `https://monero.herominers.com/api/get_blocks?height=99999999`.
- Only while a block of P2Pool's form in the window is not proven: `https://p2pool.observer/api/found_blocks?limit=20` and the same on `mini.` and `nano.`.
- Nothing else. C20 fails when another address is asked. A redirect is not followed.

*At worst.*

- **A list that lies** gets its name on blocks that nobody else claims, marked as its claim. It turns other lists' names into `disputed`, for as long as those blocks are in the window (about eight hours), also when the list is put right before that. It cannot take a proof away, add to a count of proven blocks, or get a word of its own into the feed. In time it costs 8 s, beside the others.
- **An observer that lies** proves nothing without the key of the block's coinbase. It can cost ten node questions a run, with less than 1 ms of arithmetic each. It can delay another observer's proof but not keep it out, as long as the node answers ten questions in a run: each run starts ten blocks further on, whatever is listed. Whoever builds a block of P2Pool's form outside the public side chains and gives an observer its key and root would see it proven.
- **A node that lies** can give wrong hashes only for the heights it was asked about, in most runs the newest dozen or so. Those blocks lose their names until an honest answer, and get them back only while a list or an observer still holds them.
- **A node and an observer that lie together** could pass a block off as P2Pool's: the coinbase comes from one node's answer, and the job does not work out the block's hash from it.
- **The store is believed.** A false row in it that is well formed would be shown and counted.

*Known limits beyond section 3's, also in the pull request.*

- When the chain replaces more than ten blocks at once, those further down keep their old rows.
- The attribution rows hold no hash. A block that is replaced after the recorder read it still counts under the old block's evidence, and a list that names the new one makes its row here `disputed`.
- A job that has stopped still reads "live". Only `updatedAt` shows it.
- A proof rests on one node's answer.
- Everything ran on stubs. The first real answers come with the first runs in production.
- When the node is too slow for ten questions in a run and an observer lists wrong entries, a right proof can wait as long as the number of blocks that need one stays at an unlucky value, such as 10 or 20.

*New assertions, 122 places with 1,163 checks in `verify-poolclaims.mjs`, and for each a broken copy that failed it. 165 copies, each with one change, all outside the repo.*

```
C1 · the lists: id, name, site, address and format <- a pool with a view key is put on the lists
C1 · the observers: id, name and address <- an observer address changed
C1 · P2Pool itself <- P2Pool's own site changed
C1 · every level of the data is frozen <- the data is not frozen
C1 · a pool that can be proven is in no list <- a pool with a view key is put on the lists
C2 · the whole blob <- the blob carries the whole hash and a name
C2 · the answer <- what a list says is kept beside its blocks
C3 · kryptex: the right height with another block's hash names nothing (and 4 more like it) <- Nanopool is read by height instead of block_number
C3 · kryptex: the right hash names the block whatever the height beside it (and 4 more like it) <- a hash counts only at its own height
C3 · kryptex: a hash in capitals is the same hash (and 4 more like it) <- capitals are not folded
C3 · kryptex: no entry with the hash "" (and 29 more like it) <- a hash is not measured
C3 · kryptex: no entry with the height null (and 34 more like it) <- a height is not checked
C3 · a block listed twice is one block <- a block listed twice counts twice
C4 · p2poolMain: all three fit (and 2 more like it) <- an observer is never asked
C4 · capitals are the same values <- capitals are not folded
C4 · another key <- the key is not compared
C4 · another root <- the root is not compared
C4 · one character off in the hash, in the root or in the block's public key, wherever it is <- the hash is compared by its first 16 characters
C4 · the key and the root of this block under another hash <- the shape alone is enough
C4 · the form alone, when no observer lists the block <- the shape alone is enough
C4 · the same key written past the order of the group <- a key past the group's order is taken
C4 · the key zero, which everybody knows, even in a block built with it <- the key zero is taken
C4 · a coinbase with one output <- the form is not looked at
C4 · another order of tags, everything else in its place <- the form is not looked at
C4 · the root in the merge-mining tag, but not at its end <- the root may stand anywhere in the coinbase
C4 · a merge-mining tag too short to hold the root <- the length of the tag is not looked at
C4 · a block that cannot be read <- an error counts as a proof
C4 · a node that does not have the block <- an error counts as a proof
C4 · an observer's entry with {"key":""} is none (and 3 more like it) <- an observer's entry is not checked
C4 · a wrong entry of one observer does not spoil another's, and the block is asked for once <- only the first observer's word is tried
C5 · none: list A in run 0, list B in run 0, proof in run 0: after run 1 (and 575 more like it) <- a dispute is forgotten by the next list
C5 · none, A 0, B 0, proof 0: counted once, as unnamed (and 191 more like it) <- the summary counts a claimed block as proven
C5 · control: all 192 orders ran, and every kind of evidence came up <- gate: the orders of arrival are not all run
C6 · four blocks named in the first run <- a missing hash is not asked for
C6 · nothing lists them any more: every row stays as it was <- only the hashes of this run count
C6 · another hash: the claim is gone, although the pool still lists the block that lost <- a changed hash keeps the old claim
C6 · the rows below the newest ten are not asked again <- every hash is asked again on every run
C6 · a list, a dispute and a proof all go with the old hash, and the new block can be claimed at once <- a changed hash keeps the old claim
C6 · no node: nothing is known to have changed <- a block without a known hash gets a row
C6 · the first answer after that still finds the change <- the ten before a missing hash are not asked again
C7 · a list that answers too late: the old claim stays, its new block has no name, the other list's has (and 10 more like it) <- an error status is read all the same
C7 · a list that answers too late: failing, with the time and count of its last good answer (and 10 more like it) <- an error status is read all the same
C7 · a list that answers too late: the run succeeds and names it (and 10 more like it) <- an error status is read all the same
C7 · a list that answers too late: 8 s for each list, 19 s for the node (and 10 more like it) <- the node has no time limit of its own
C7 · a list that answers too late: the feed shows that one as failing (and 10 more like it) <- an error status is read all the same
C7 · a list that answers too late: back, it names its block (and 10 more like it) <- an error status is read all the same
C7 · control: an answer of 250 KB is read <- an answer may hold 200 KB
C8 · kryptex down: the other four name their blocks (and 4 more like it) <- one source that fails fails the job
C8 · p2poolMain down: another one still proves the block (and 2 more like it) <- leak: the answer, among the failed ones
C8 · p2poolMain down: and only that one is failing (and 2 more like it) <- an observer is never asked
C8 · no list answers: 500, and every one is named <- the job is fine when nobody answers
C8 · no list answers: the claims stay and the store says that all five fail <- nothing is stored when nobody answers
C8 · no list answers but an observer does: 200 <- leak: the answer, among the failed ones
C9 · xmri:record:blockattr:v1 unreadable (and 1 more like it) <- an unreadable store is an empty one
C9 · xmri:record:blockattr:v1 holds {"v":2,"rows":[],"sources":{}} (and 11 more like it) <- a claims blob of another version is taken
C9 · a claims blob without its sources <- a claims blob without sources is taken
C9 · no store configured <- an unreadable store is an empty one
C9 · no attribution row (none at all): nothing to do (and 1 more like it) <- an empty window is worked on
C9 · a write that fails is a failed run <- a failed write is a good run
C9 · the feed does not show the stored row [3900000,"5d831035bdcff577","evil","list",5] (and 11 more like it) <- a stored hash is not checked
C9 · the job drops the stored row [3900000,"5d831035bdcff577","evil","list",5] (and 11 more like it) <- a stored proof may name any pool
C9 · and writes only the eight sources it knows <- an unknown stored source is carried along
C10 · an unproven block: the observers are asked, and the node for no block that none of them lists <- a block is asked for although no observer lists it
C10 · still unproven: asked again, and nothing written <- every run writes
C10 · an observer lists it: proven and written <- the job writes twice
C10 · nothing to prove and nothing new: two reads, five lists, one node call, no write <- the observers are asked while any block has P2Pool's form
C10 · a list that holds one block more is a change <- a change in what a list holds is not written
C10 · a list that starts to fail is a change, and one that goes on failing is none <- a list that starts to fail is not written
C10 · an observer that is not asked keeps what was last known of it <- the observers are asked while any block has P2Pool's form
C10 · the window moves with the attribution rows <- rows outside the window are kept
C11 · the first run: the whole window, in one call <- a missing hash is not asked for
C11 · after that: the newest ten <- every hash is asked again on every run
C11 · a hash is missing further back: from ten blocks before it <- the ten before a missing hash are not asked again
C11 · and the row is back <- a missing hash is not asked for
C11 · a node that sends other hashes for all of them reaches the newest ten only <- a header is taken as it comes
C11 · so an older claim is safe from it <- a node may answer for heights it was not asked about
C11 · ten rows are checked again, also when the recorder has left blocks out <- ten heights are asked again instead of ten rows
C11 · never more than the 1,000 headers a public node gives, and no row without a hash <- more than 1,000 headers are asked for
C11 · fourteen to prove: ten in one run, four in the next, each once, and never the one that no observer lists <- a block is asked for although no observer lists it
C11 · all fourteen proven <- only the hashes of this run count
C12 · a node that takes 4 s an answer: four of eight blocks, then the write <- proving goes on after 19 s
C12 · the other four on the next run <- a part of a key, turned round, is stored
C12 · one node, five lists and three observers side by side: none waits for another <- the lists wait for the node
C12 · no node: blocks with a known hash are still named, the new one waits <- without a node the lists are not used
C12 · and the question to the node is cancelled <- the node is not told that its time is up
C13 · no header: 401, and not one call (and 5 more like it) <- the secret is looked for anywhere in the header
C13 · control: with it the store is read <- the store is read before the secret is checked
C14 · both blocks named <- the job has no node caller of its own
C14 · with two questions to a node <- the job has no node caller of its own
C14 · and `at` is the time of day <- the job has no clock of its own
C15 · no claims yet: today's bytes first, then the new key (and 8 more like it) <- the feed fails with its claims
C15 · no claims yet: claims (and 8 more like it) <- an error in the feed has no claims key
C15 · no claims yet: 200, cached as "s-maxage=60, stale-while-revalidate=300" (and 8 more like it) <- claims that do not exist yet count as a failure
C15 · two store reads and nothing else <- the feed reads the attribution key twice
C16 · one row for each block <- Nanopool is read by height instead of block_number
C16 · each block once, under its strongest evidence <- the summary counts a claimed block as proven
C16 · the six add up to the blocks <- the summary leaves out the disputed ones
C16 · the block a list claims stays proven for its pool, there and in that count <- the feed writes claims into today's rows
C16 · only the blocks of this answer <- the summary counts only blocks that have a row
C17 · a proof in the store stays; blocks that somebody else has a claim to are disputed; only the unclaimed one gets the name, as a claim <- a strange entry breaks the whole answer
C17 · both proofs still count <- a strange entry breaks the whole answer
C17 · nothing it wrote beside heights and hashes is stored, answered or shown <- what a list says is kept beside its blocks
C17 · a proof that comes later ends a dispute <- a dispute is never proven
C18 · run at minute 0: ten questions, no proof (and 1 more like it) <- a hundred blocks are proven in a run
C18 · one lists every older block, from minute 0: the other's block is proven within three runs (and 49 more like it) <- turns move on once an hour
C19 · at 3, 8, 13 and so on, every hour <- the job runs on the tens
C19 · on no minute of another job <- the job runs on the tens
C19 · control: the recorder takes every minute, and there is no sixth job <- there is a sixth job
C19 · 30 s at most <- the job may take 60 s
C19 · two reads and one write <- the store is read before the secret is checked
C19 · 26784 commands a month <- the job runs every four minutes
C19 · 373752864 bytes a month (attribution 11575, claims 15144) <- gate: the largest state is not the largest
C20 · two observers send a broken answer with a key in it <- leak: the answer, among the failed ones
C20 · an error nobody foresaw is a fixed sentence <- an unforeseen error is described in the answer
C20 · not one of 177 keys, in hex, turned round or in part, in 3314 store bodies, printed lines and answers <- a key is logged
C20 · control: ten characters of one, or one turned round, would be found <- gate: the search for keys finds nothing
C20 · control: store bodies, printed lines, answers and feeds, of more than a hundred runs each <- gate: the orders of arrival are not all run
C20 · a store body has heights, hash16s, times, counts and our own words, nothing else (and 2 more like it) <- leak: console.table, as bytes
C20 · and one header <- leak: a header of the answer
C20 · every call to a source: a plain GET, our name, no redirect, a time limit <- our name is not sent
C20 · control: all eight were asked <- an observer is never asked
C20 · and nobody else <- leak: the name of a store key
```

*Edited assertions, each seen to fail on a broken copy.*

| Where | Old | New | Failed when |
|---|---|---|---|
| `verify-record` AT16, title | "one store read" | "one read of each of the two store keys" | |
| AT16, keys of the feed | the eight keys | the same and `claims` | the feed has no `claims`; the feed has a tenth key |
| AT16, store calls | 1 | 2 | the claims key is not read; a third key is read |
| AT16, with both tokens set | 1 call | 2 calls | the same two |
| AT17, the degraded answer | without `claims` | with `claims` as unavailable | the degraded answer has no `claims` |
| `verify-nodes` §13a, functions in `vercel.json` | 8 | 9 | the job is missing; there is a tenth |
| `verify-bounded`, approved caps | three names | the same and `POOL_LIST_MAX_BYTES` | the job uses a cap with another name; it reads without a cap |

DECISIONS:
- None by Aqua during the session. These are the lead's, each easy to undo.
- *Three files for the change.* Data, rules and job are apart, because the feed needs the rules and must not load the job, the only file that handles keys.
- *A proof in the claims rows is not touched by a list.* That row is the only place where the proof is kept. A list that claims a block proven by view key does make the claims row `disputed`, as section 3 D says; the proof is in the attribution rows, and the block still counts as proven by view key.
- *A proof that comes later replaces `list` and `disputed`.* Side chain stands above both.
- *A source that answers without one usable entry counts as failing.* That is how a changed format shows.
- *The right hash with a wrong height beside it still names the block.* The hash decides; the height only has to be a whole number.
- *The proofs take turns.* Ten a run, and each run starts ten blocks further on among those that need one, whatever the observers list. Taken from the oldest on, ten wrong entries would hold back every later proof.
- *The ten hashes that are asked again are counted from the first unknown one.* After a spell without a node this still finds a block that was replaced meanwhile. Deeper than ten stays unnoticed, as section 3 C gives the number, and the rule sentence says so.
- *The observers are asked beside the lists, not after them,* when the window held an unproven block of P2Pool's form at the start of the run. One that is not asked keeps its last state.
- *A newer `lastOk` alone is no reason to write.* It reaches the feed with the next change, in practice with the next block.
- *The feed's cache.* No claims yet: 60 s, as today. Claims that cannot be read: 30 s.
LEDGER-LINE: I-10 and R-12 are in the ledger, as the brief gives them. No others proposed.
INFERRED:
- The sites of Kryptex, SkyPool and HeroMiners (`pool.kryptex.com`, `skypool.xyz`, `monero.herominers.com`) were taken from their API hosts. The brief gives addresses only, and nobody opened them here.
- PINS says that `verify-nodes` counts the files that use the node list. No such count was found. What changed there is the number of functions in `vercel.json`.
- The formats of the lists and observers are section 2's. No real answer was seen here.
SCOPE SWEEP: new: `api/_pool-lists.js` (data), `api/_claims-core.js` (rules, no I/O), `api/cron/poolclaims.js` (the job), `api/_tests/verify-poolclaims.mjs`. Changed: `api/feeds.js` (one branch, its catch line and the head comment) · `vercel.json` (one function, one cron) · `ci.yml` (one step) · the assertions above · the ledger and this file · in the stamp commit `app/src/data/siteVersion.ts` and `handoffs/LOG.md`. The rules have a file of their own because the feed needs them and must not load the job, the only file that handles keys.
DISCLOSED:
- `verify-bounded` was edited, although PINS does not name it: its list of approved size caps has one more name.
- The first version of C20 could miss a key that another method prints or that is stored in another encoding. Review round 1 found it with ten one-line leaks. The job itself never leaked; all ten now turn C20 red.
- C20 still has two gaps, both Low (review round 2). A number of up to ten digits may stand in a count, so four bytes of a key would pass there. And a write that goes round `process.stdout` and `process.stderr`, straight to a file for example, is not seen. The job does neither, and it takes deliberate code to do it.
- One check whether the five lists can be reached from this session was tried and refused by the session's network. Nothing got to a pool. The observers were not tried, because their answers hold keys and would have been printed.
- A slip in a shell command left two small text files with test output outside the repo, in the session's container. Deleting them was refused by the session's safety check, so they stay until the container is gone. Aqua has their names.
- A read of the open pull requests was refused because its command named a field with the word merge in it. It was repeated without that field.
PR: the draft into `main` that carries this file. Its number and link follow in the stamp commit.

## 8 · FEEDBACK (L2 to L3, read first)
