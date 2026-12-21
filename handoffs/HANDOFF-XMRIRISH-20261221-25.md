---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-25
branch: claude/dreamy-volta-1ase5h
target: main
status: done
archived: true
archived-closed: 2026-12-21
written_by: cowork
owner: claude-code
---

# HANDOFF — who mined it: view-key pool attribution kept by the recorder, and fee rows that catch up

Base: `origin/main` at `17b4690` (`17b46908116ed76c537a21f3519c0911802c64f7`, the #252 merge). `git fetch origin`; if `origin/main` is anything else, STOP and report. Put the session's assigned `claude/…` branch at `origin/main` and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-25.md`. **The pull request targets `main`, not `v7`.** Do not touch `v7`; another session is working there.

**Why:** the site reports every block as "Solo/Unknown". A pool that publishes its private view key can be proven from the block itself: re-derive the coinbase output from the pool's address and key, and compare it with the key on chain. The recorder already holds every new block's `get_block` answer, so it can judge each block once, for everyone, with no node call of its own. Separately, a third of the blocks since -23 landed have no fee row, because of a rule L2 wrote into -23.

**Visible change: none.** One new feed, `/api/feeds?src=blockattr`, that no page reads yet, and fewer gaps in `src=blockfees`.

**For Aqua, at merge time:** a merge commit. Per minute with a new block the attribution adds no node call, one store read, one store write and a few milliseconds of CPU: about 43,000 store commands and about 0.5 GB of store traffic per 30 days at a ring of 240 rows. With it, L2 estimates the recorder at about 8 GB in a normal month, against the Free plan's 10 GB; the store was still on that plan on 21 Dec at 19:07 UTC.

## L2 RESOLUTION (answers to -23's ledger)

- **VERIFY.** #252 merged into `main` as `17b4690` with all checks green. Production reads `v6 · #252`, the log line carries `fees=`, and `src=blockfees` is live. L2 recomputed the first fee row (block 3,832,947) from the chain through `/api/xmr`: 19 of 19 columns equal.
- **ANSWERS** to -23 §8.
  1. *(a node claiming exactly 2,000 ids can hold the fees part 30 s a minute)* DEFERRED to the tip-verification handoff on `main`, with -22's three Lows and the block part's own 44 s race.
  2. *(is the read-only token set in production)* Aqua's dashboard lists a variable of that name for every environment. L2 read names only.
- **FINDINGS.**
  1. **Fee rows are missing.** From block 3,832,947 to 3,832,979, 20 of 33 blocks have a fee row. Production's log shows why. Between 18:47 and 19:03 UTC on 21 Dec, thirteen runs logged `fees=skipped`: five with no pool list, and eight with the pool appended but the run slow (5.6 to 13.1 s). After each gap the fees part took the newest two heights and moved on, so the older ones were never read (for example 18:55, `blocks=3 … fees=2`). "The newest two" was L2's wording in -23's brief. Part C fixes it.
  2. **The site names no pool.** `/api/xmr/mining/pools` answers 100% "Solo/Unknown", and `/api/xmr/block/3832930` answers `pool_type: "solo"` for a block this handoff's vector proves was paid to a pool. That is `api/xmr.js`, and it is a later handoff, not this one.
  3. **L2 proved the method independently** (its own Keccak-256, Ed25519 and base58, outside the repo) on production's own node data: all vectors in §2, and all five registry entries pass `a·G == A`. Over the 76 blocks the recorder held (3,832,902 to 3,832,979): 29 proven by view key, 8 of P2Pool's shape, 39 unattributed.
- **Rulings (Aqua, 21 Dec).** A pool's published view key may sit in the repo as a public constant, each with a link to where the pool publishes it. This does not relax the rule on the site's own secrets. The store stays inside its Free plan, so the ring holds 240 rows (about 8 hours) for now; it grows to 720 when the store plan or the recorder's write pattern changes. Attribution stays node-only for V7.0: no pool list, no other site, no fingerprint. No surface and no feed prints a view key's value; they link to the pool's page. The five entries are switched on before their source links are known: the pool marks ship first, and Aqua supplies each pool's page afterwards.
- **FOLDS.** None.

**Push rule (Aqua, 20 Dec).** When every local gate is green and you have no open `QUESTION:`, push the branch and open a draft pull request into `main` without waiting. Then make the stamp commit (§4), push it, and watch CI. If a gate is red, or anything below says STOP, do not push: report. Never merge. Never push to `main` or `v7`. After the pull request merges, do nothing further: no follow-up pull request.

## 1 · GOAL

- `api/_viewkey.js` decides, from a miner transaction alone, which registry pool a block's reward was paid to, under the authorship rule.
- `api/_pool-keys.js` holds the five pools' public pairs, each with a place for the link to the pool's own page.
- The recorder keeps one attribution row per block it fetched in that run, and `/api/feeds?src=blockattr` serves the rows, the registry and a summary from the store only.
- A row is complete or absent. A block nothing proves gets a row with `pool: null`. Nothing is ever called "solo".
- The fees part reads every recorded height in order, so a slow or skipped minute delays fee rows and no longer loses them.

## 2 · CONTEXT

Measured by L2 on `main` at `17b4690` and on production on 21 Dec. Re-measure line numbers before relying on one.

- **Where the block answers are:** `api/cron/record.js` line 440, `blockAnswers`, the block part's `get_block` answers by height. `JSON.parse(answer.json).miner_tx` has `vout` (each `target.tagged_key.key` and `.view_tag`, or `target.key` before view tags) and `extra` (an array of byte values). The fees part already reuses the map, and reads a block itself when the map lacks it (line 675).
- **Ring patterns to copy:** -22's block rows and -23's fee rows in `api/_record-core.js` (key, cap, `fields`, row validator, append, envelope, degraded envelope) and their blob handling in `api/cron/record.js` (the `meta` hint with the blob's newest row as the authority, write order, never overwriting an unreadable blob, the tip guards).
- **Feeds:** `api/feeds.js` line 161, `FEEDS_SRC_KEYS`.
- **CI:** each `api/_tests/verify-*.mjs` is its own step in `.github/workflows/ci.yml`.
- **No dependency is available.** There is no root `package.json`, and the API functions import no package. Node has no Keccak-256 digest: `sha3-256` is a different hash.
- **The method, exactly:**
  1. **Address.** Monero base58 decodes in blocks of 11 characters to 8 bytes, the last block by the table `{0:0, 2:1, 3:2, 5:3, 6:4, 7:5, 9:6, 10:7, 11:8}`. A standard address is 95 characters and 69 bytes: network byte, spend public key `B` (32), view public key `A` (32), checksum (4) = the first four bytes of Keccak-256 of the first 65. Accept network byte 18 only.
  2. **Registry gate.** With `a` the view key read little-endian and reduced mod ℓ, `a·G` must equal `A`. An entry that fails is dropped.
  3. **`tx_extra`,** tag by tag: `0x00` padding (1 byte); `0x01` transaction public key `R` (32 bytes); `0x02` extra nonce (a length byte, then the data); `0x03` merge-mining tag (a length byte, then the data); `0x04` additional public keys (a count byte, then 32 bytes each). Any other tag, a length byte of `0x80` or more, or a field running past the end: the coinbase is unreadable. Keep the tag order, the nonce length and the number of `0x03` tags.
  4. **Derivation.** `D = 8·(a·R)`, compressed. Decoding `R` refuses a y of p or more, a point off the curve, and x = 0 with the sign bit set: each means "no proof", never an exception.
  5. **View tag,** for output index `i`: the first byte of Keccak-256 of the 8 ASCII bytes `view_tag`, then `D`, then `varint(i)`. If the output carries a view tag and it differs, this output is not the pool's.
  6. **Scalar.** `s` = Keccak-256 of `D` then `varint(i)`, read little-endian, mod ℓ.
  7. **Derived key.** `P' = s·G + B`, compressed. Equal bytes with the output's key mean the output pays the pool.
  8. **Authorship.** A match names the pool only when the coinbase has exactly one output, or the entry is marked `coinbasePayouts` and the coinbase is not P2Pool-shaped. **P2Pool-shaped** means more than one output and tag order exactly `1, 2, 3`. A registry pool's output inside a P2Pool-shaped coinbase is a payout, not authorship.
- **Constants and vectors** (all hex; L2 reproduced every one):
  - Keccak-256 of the empty string: `c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470`. Of `abc`: `4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45`. It must not be `a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a` (that is SHA3-256 of the empty string).
  - `G` compressed: `5866666666666666666666666666666666666666666666666666666666666666`.
  - **Positive, block 3,832,930** (one output, proves to `supportxmr`). `extra`: `032100d4c00c3b9dd9f17507618420517777b980cd257a2420a06709e826b76d081e31012e64024d3246663dc7476728d2c2d7c16e6e0bbfb3bc57a962bfe670e46527e2023c00000ea71ab723bb00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000`. Tags `3.1.2`, nonce 60 bytes, one merge-mining tag. `R` = `2e64024d3246663dc7476728d2c2d7c16e6e0bbfb3bc57a962bfe670e46527e2`. `D` = `16078b09b0903787769a402a99de79e81cb31f7857e19e0d5f478461a6ac5c88`. View tag `7c`. Output key and `P'` = `2bcd3e5a1b1ba4d04c73c906842bc3f0606761e9d2c39f086f481c9ad6f74a8a`.
  - **Negative, block 3,832,929** (one output, proves to nobody). `extra`: `01bdc812bb579dbb191bae3de08d18241212d0f17cdbe0ddf559357f1eb626aee2020832820d6663020000`. Tags `1.2`, nonce 8. Output key `0f39f73a2e38b552114aaa37e5fb670aed4345f479e0b4d5d0f5e115a2d5a710`, view tag `0a`.
  - **`hashvault`, block 3,832,932.** `extra`: `032100dd6c96f61a20c2c688a248794c7ab02d7788775338336ae876d41cc8445d7f6f01aac605bca0bfa0d70f0ca76772dcff5a493105a896899dc2a8d1a0e65060fe3202110000008a27e84100000000000000000000`. Output key `2b71bf4f812b569c17f55780a7f7720a52cbb567f0282d5d9d3b027b962e18e4`, view tag `a6`.
  - **`moneroocean`, block 3,832,907.** `extra`: `03210077a62e4843715b22e32cba1e5af9751ba4b805fa5885cfae8f4c1223287ed2c0011afe310de0db0c5ed3e1d2d42f211bc09760c366f9b7b01fe4f953450668e3ce02110000091bbdfacd00000000000000000000`. Output key `37fe50c1c0a8bf5e633a0c65168669454be56080f81afe77bff827319b542a06`, view tag `1d`.
  - **`xmrpoolEu`, block 3,832,971.** `extra`: `01c5e4174bfc2900ad00adda40164b57091c7b594dcd225c6891bc0778a40f71a80212b32384914f52545435700000000000000000`. Tags `1.2`, nonce 18. Output key `4faf09ddc09774f6565ce581061dd9f3179040c2ba345b627d89cbd97095c51d`, view tag `d6`.
  - **P2Pool shape, block 3,832,926** (39 outputs). `extra`: `0177e706df4be42245d47601186a972c632e2d93b694aa0f7aa0497b8b782089250204e39c733c0321084245161fa2751a7477abdad38ec029b1fb155d482cbcbf2bb5f349c6e61b6227`. Tags `1.2.3`, nonce 4, one merge-mining tag. The first output's key is `f2a61482de027614cc0fc1fa069e0f5d371d740dab9a536afe749b6d02fe5afb`, view tag `2b`; a fixture may fill the other 38 with any distinct valid keys.
- **The registry seed** (address, view key, `coinbasePayouts`):
  - `supportxmr` · SupportXMR · supportxmr.com · `467Z6kX12fcVDh3SxW32jF9f144Mh5pKE8ccedhTFSSXDHxWR7HxBnxaVzMbPwwv5fNF5LzWNmoSRVVdij4qukNFPyWbxbR` · `a07967443dd18cdf991cafd8d6dfb0d5f35cd7da7d31d577f778ed3b2b2e9d08` · no
  - `hashvault` · HashVault · hashvault.pro · `43MadZ2x3FNiaCAMMrWkHLcSjC5v2QGcs5oZJDqXwyA6VQ454AASYihRbAtznDXS9C1eDhvmAu6u6WCdjxXKY4QUL8H5tYD` · `9fefce4d3f4a91b90f78aadb608fec20b01ca6f303cdc44f837c86ec60ff220e` · no
  - `moneroocean` · MoneroOcean · moneroocean.stream · `48VGGDaFWeedcSGkJ1Ww3eUnMxzGCgoMwV6ZS5enen9u1PjoWduKxszcy81zLCvoDEUmeBoGXu2adEqWV1Z6aGGHECnymR6` · `2f7c00584635ec0b51f0b40b92f1f4bdbc35c88ac5cfe8a4de86b40a56949f08` · no
  - `xmrpoolEu` · xmrpool.eu · xmrpool.eu · `42j5RuCKprvdFuttzfoowP39GnVud3rAY8K5n1F4rzpwNugfuMqbi6VgFMmpCgsuX7EZ3NVKDPPXwWidiqNJDVs6J7TuA3g` · `b92a108ec4c62027a41d0a1a134465f174aec5edb96ddcfce1d2ba149b1ecf0f` · no
  - `ownblock` · OwnBlock · ownblock.xyz · `42n8gMGBrgc5UzcDTvtXBtYFfxkUfBGzKN5cMLCPzNJPgLdtbXhDBr3NJCxK9NMHF3BwHfJERS6NsStdyPypxMms2SCPGqo` · `940d3bbd1f111924209a7e7ce85b37b4b66bf40afa86e8940e19b25a87aaa709` · yes
- **What is not confirmed.** The pairs came to L2 second-hand. They are mathematically sound and they prove real blocks, which shows the reward was paid to those addresses. That each address is the named pool's is the pool's own statement, and L2 could not reach a page where a pool makes it (one site refused the connection, one does not show the pair on its pages). Aqua ruled that the entries are switched on regardless and that he supplies each pool's page afterwards: §3 item 2.

## 3 · SCOPE

**IN — Part A, the prover and the registry**

1. **`api/_viewkey.js`** (new, CommonJS, pure, no dependency, never throws):
   - `keccak256(bytes)` (Keccak-f[1600], rate 136, padding byte `0x01`).
   - `decodeAddress(str)` → `{ net, spend, view }` or `null`.
   - `parseExtra(bytes)` → `{ tags, txPub, nonce, mm, additional }` or `null`.
   - `isP2PoolShape(minerTx)`.
   - `checkRegistry(entries)` → `{ valid, dropped }`, the `a·G == A` gate.
   - `proveCoinbase(minerTx, timestampS, registry)` → `{ pool, evidence, wallet, outputIndex, viewTag, tags, nonce, mm, outputs }`, or `null` when the miner transaction is unreadable. `pool: null, evidence: null` means it was read and nothing proves a pool. `evidence` is `"viewkey"`, `"shape"` (P2Pool-shaped, `pool: "p2pool"`) or `null`.
   - Field arithmetic in `BigInt`. Constant time is not needed: every input is public. Decode each entry's `B` once per cold start.
2. **`api/_pool-keys.js`** (new, a frozen data module): `POOL_KEYS_VERSION = 1` and the five entries of §2, each `{ id, name, site, coinbasePayouts, enabled, source, checked, wallets: [{ address, viewKey, from?, until? }] }`.
   - All five ship `enabled: true`.
   - `source` and `checked`: if you can reach a page on the pool's own site, or in the pool's own public repository, that shows this address and view key, and both match, record the page and the date. If you cannot reach it or cannot find the pair, leave `source: null` and `checked: null`. Do not STOP and do not disable the entry; L2 adds the links in a later registry version.
   - If a pool's own page shows a different address or key for that pool, set that entry `enabled: false` and say so in §7.
   - A disabled entry is still checked by the gate and the fixtures. It names no block.
   - `from` and `until` (unix seconds) bound a wallet to the block timestamps it may judge. None of the five has them; the format carries them for a pool that rotates wallets.

**IN — Part B, the recorder's `attr` part and the feed**

3. **`api/_record-core.js`:** `BLOCKATTR_KEY = 'xmri:record:blockattr:v1'`, `ATTR_MAX = 240` (a named constant, so a later handoff can raise it), `ATTR_FIELDS = [height, pool, evidence, wallet, outputs, tags, nonce, mm, rv]`, `attrRow`, `attrRowValid`, `appendAttrRows` (ascending by height, capped from the front, never a duplicate height), `attrSummary(rows)`, `ATTR_RULE` and the two envelopes.
   - `pool`: a registry id, `"p2pool"`, or `null`. `evidence`: `"viewkey"`, `"shape"` or `null`. `wallet`: the index of the wallet that proved it, or `null`. `outputs`: the coinbase output count. `tags`: the dot-joined tag order, at most 8 tags. `nonce`: the extra-nonce length, or `null`. `mm`: the number of `0x03` tags. `rv`: `POOL_KEYS_VERSION`.
   - Example: `[3832930, "supportxmr", "viewkey", 0, 1, "3.1.2", 60, 1, 1]`.
   - `attrSummary` → `{ from, to, blocks, byPool: { <id>: { viewkey, shape } }, unattributed, mergeMined }`.
4. **`api/cron/record.js`:** an `attr` part after the block part and before the fees part.
   - It judges only the heights in `blockAnswers` in this run. It makes no node call, ever. A height the block part did not fetch gets no row and is never back-filled.
   - An unreadable miner transaction: no row. Readable and nothing proves: a row with `pool: null`.
   - A written row is never changed. A later registry version judges only new rows.
   - Store behaviour as the fees part: the `meta.lastAttr` hint, the blob written before the 1-minute blob, an unreadable or wrong-shape blob never overwritten (the part reports `failed`, the run answers 500, the pool minute and the block rows are still written), nothing extra on a minute with no new block, held at `skipped` when the tip is refused.
   - The log line gains `attr=<n|notdue|skipped|failed>` at the end, and the response gains `attr`. Neither carries a hostname, a key or an exception text.
   - Update the budget arithmetic in the file header and the operator's reset note.
5. **`api/feeds.js`:** `src=blockattr`, store only, read-only token, zero node calls. Live: `{ source, status: "live", updatedAt, rule, fields, rows, registry, summary }` with `s-maxage=60, stale-while-revalidate=300`. Empty, unconfigured or unreadable: a degraded 200 with `s-maxage=30`.
   - `registry`: `[{ id, name, site, address, coinbasePayouts, enabled, source, checked, version }]`. **No view key in the feed.**
   - `rule`, four lines, in these words or closer to the code:
     1. A pool is named only when the block itself proves it. `viewkey`: the coinbase output re-derives from the pool's published address and view key, and the pool took the whole reward or pays its miners inside the coinbase. `shape`: more than one output with tx_extra tags exactly 1·2·3, the form P2Pool builds; inferred, not proven.
     2. `pool: null` means nothing on the block proves a pool. It is not a solo block and not one pool. A pool that publishes no view key is never named here.
     3. `rv` is the registry version that judged the row. Rows are never re-judged. A height with no row was not examined.
     4. `tags`, `nonce` and `mm` describe the miner transaction's extra field: the tag order, the extra-nonce length in bytes, and the number of merge-mining tags.

**IN — Part C, fee rows that catch up**

6. In the fees part, take the **oldest** `FEES_PER_RUN` heights in `(lastFees, lastBlock]`, not the newest. A height whose answer `blockAnswers` lacks is read as the code already reads it.
   - A height that yields no row because of the block itself (too many ids, over the byte cap, the ids do not match) is passed at once, as now.
   - A height the node failed to answer is tried again on the next run, and is passed once it is more than 30 blocks below `lastBlock`.
   - Catch-up never reaches below the block record's oldest row.
   - Every bound the fees part has today stays: `FEES_PER_RUN`, `FEES_MAX_TXS`, `FEES_END_MS`, the tip guards.
7. Read the code for why `fees=skipped` was logged on minutes where the pool was appended and the run took 5.6 to 13.1 s, and state the condition in §7. Do not loosen it; if it looks wrong, return `QUESTION:`.

**IN — Part D, gates**

8. **`api/_tests/verify-viewkey.mjs`** (new, offline) and its CI step. Cases by name:
   - the Keccak vectors, and not equal to SHA3-256 of the empty string; `G` encodes as in §2;
   - the address checksum; network bytes 42 and 19 refused;
   - `a·G == A` for all five entries, and an entry with one flipped key byte dropped;
   - each real vector of §2: the four pools prove to their own entry and to no other, block 3,832,929 proves to nobody, block 3,832,926 is `shape`;
   - the view-tag fast path agrees with the full derivation on 1,000 seeded cases (build outputs with the module's own forward derivation, and prove the forward derivation against the real vectors first);
   - malformed inputs never throw: a non-canonical `R`, an off-curve `R`, extra cut mid-field, a length byte of `0x80`, tag `0x04`, an empty `vout`, no `extra`;
   - a P2Pool-shaped coinbase holding a registry pool's output → `shape`, never `viewkey`;
   - a two-output coinbase that is not P2Pool-shaped, with an output of a pool that is not `coinbasePayouts` → unattributed; the same with a `coinbasePayouts` pool → that pool;
   - a disabled entry proves nothing; wallet `from` and `until` are respected.
9. **`api/_tests/verify-record.mjs`**, new named cases:
   - attr row order and validity; an unreadable miner transaction → no row; nothing proves → a `pool: null` row;
   - the `attr` part makes zero node calls and judges only `blockAnswers` heights;
   - a wrong-shape attr blob → `failed`, 500, never overwritten, with the pool minute and block rows still written;
   - no new block → no extra store command; the log line's new shape; the feed envelope (live, degraded, unknown key → 400); no view key anywhere in the feed's bytes;
   - Part C: after three skipped runs and five new blocks, the next runs write fee rows for all five in height order; a node failure on one height is retried and is passed beyond 30 blocks; a block-caused miss is passed at once; nothing below the block record's oldest row is read.

**OUT (non-goals)**

- Any edit to `api/xmr.js` or `api/_queue.js`. `identifyPool`, block detail and `mining/pools` are a later handoff. If this seems to need one, STOP and return `QUESTION:`.
- Any pool list, any other site's data, any coinbase fingerprint, any third-party call from the job or the feed.
- Re-judging old rows, back-filling attribution, and changing the 14-column block rows or the 19-column fee rows.
- Any page or client code; `vercel.json`; `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`; anything on `v7`.

## 4 · CONSTRAINTS

- **Fail safe.** A maths or parse problem gives "no proof" or "no row", never a name. No exception leaves `_viewkey.js`.
- **The authorship rule is load-bearing.** One output, or a `coinbasePayouts` pool on a coinbase that is not P2Pool-shaped.
- **Only an enabled entry names a block.** `source` may be `null` for now, by Aqua's ruling. The feed then shows `null`, never a guessed link.
- **The view keys are public constants** by Aqua's ruling, in `api/_pool-keys.js` and in this file. They appear nowhere else: not in the feed, not in a log line, not in a response. The site's own secrets are untouched by that ruling: never read, print or ask for a token or an environment value.
- **Own code.** Write the prover from the rules in §2. Do not copy another project's implementation.
- **Never lose stored data.** Append only, capped from the front. Production's blobs from before this change must read correctly on the first run, with no `lastAttr` in `meta`.
- **Credentials:** the job writes with the write token; the feed reads with the read-only token.
- **Cost:** report the measured CPU per block for five entries in §7. If it is over 60 ms, STOP and return `QUESTION:`.
- **Reviews before the push:** `security-auditor` on `_viewkey.js`, the `attr` part, the feed and Part C. `director-quality`, or the lead against execution transcripts, re-judges every new or changed assertion with a failing-side probe. Say in §7 who did it.
- **Bundle:** 0 B delta. Any change: STOP.
- **Self-closing:** after the draft pull request exists with number `N`, one stamp commit sets `SITE_PR = N`, adds the LOG line and closes this file (`status: done`, `archived: true`, `archived-closed: <date>`, §7 complete).
- **Git:** no amend, no rebase, no force-push. Group commits by part. Ask before any Vercel deployment; the branch preview builds by itself.
- **Fix rounds:** each fix is one new commit with a "fix round n" note in §8. After two rounds still red, STOP and report.
- **Public repo:** every at-word in a commit message or the pull request body goes in backticks. No local machine paths.

## 5 · DONE-CRITERIA

- [x] `verify-viewkey.mjs` passes every case in item 8 by name, each shown failing once on a broken subject.
- [x] `verify-record.mjs` passes every case in item 9 by name, each shown failing once on a broken subject; its earlier cases are green or changed on purpose and listed in §7.
- [x] `git diff origin/main HEAD -- api/xmr.js api/_queue.js vercel.json` prints nothing.
- [x] `git diff --name-only origin/main HEAD` lists only: `api/_viewkey.js`, `api/_pool-keys.js`, `api/_record-core.js`, `api/cron/record.js`, `api/feeds.js`, `api/_tests/verify-viewkey.mjs`, `api/_tests/verify-record.mjs`, `.github/workflows/ci.yml`, `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and this handoff.
- [x] `grep -rn` for each of the five view keys finds it only in `api/_pool-keys.js`, the test fixtures and this handoff.
- [x] `typecheck`, `build`, `verify:static`, `verify:bundle` (0 B delta), every `api/_tests/verify-*.mjs` and the six offline app gates: green.
- [x] `security-auditor` returned no open finding of Medium or higher, and the gate re-judgment is recorded.
- [x] §7 complete, including which entries are enabled and where each source is.
- [ ] Pushed, the draft pull request into `main` open, the stamp commit pushed, CI green on the latest commit. — *Pushed, draft PR #254 open and stamp commit pushed: done. CI is judged on this stamp commit itself, after it is pushed, so it cannot be ticked in it; the result is reported on the pull request.*

## 6 · VERIFY COMMANDS

```
git fetch origin && git rev-parse origin/main
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
cd .. && git diff --name-only origin/main HEAD && git diff --stat origin/main
```

**Before merge** (L2 checks the preview): `src=blockattr` → 200 unavailable; an unknown key → 400; no view key in any response; `src=blockrecord`, `src=blockfees`, `src=poolrecord` and the queue route unchanged; the label reads `v6 · #N`.

**After merge** (L2 checks production): the log line carries `attr=`; `src=blockattr` goes live within minutes; L2 re-derives one row of each kind from the block with its own code and compares every column; fee rows are contiguous from the first height after the deployment.

## 7 · REPORT

status: done
archived-closed: 2026-12-21
pr (into main): #254 · https://github.com/aqua-019/satoshis-vision-v1/pull/254 (draft)
branch (the session's): claude/dreamy-volta-1ase5h
commits:
- `e8ad1ca` docs(handoffs): open XMRIRISH-20261221-25
- `183b1aa` feat(api): the view-key prover and the pool registry (Part A)
- `d4f7ac0` feat(api): record who mined each block, and let fee rows catch up (Parts B and C, one commit because both live in `api/cron/record.js`)
- `a3bb9e2` test(api): gate the view-key prover, the attribution ring and the fees catch-up (Part D)
- then this stamp commit
base SHA (main): `17b46908116ed76c537a21f3519c0911802c64f7`. Re-fetched before the push and before this commit: unchanged.
node version(s): v22.23.5 locally. CI uses the workflow's `22`.
files added or changed:
- `api/_viewkey.js` (new, 1,004 lines): the prover. Own Keccak-256, Ed25519 arithmetic, Monero base58 decoder and extra-field reader, plus `checkRegistry` and `proveCoinbase`. No import, no store, no network, no log line.
- `api/_pool-keys.js` (new, 129 lines): `POOL_KEYS_VERSION = 1` and the five entries, deeply frozen.
- `api/_record-core.js`: the attribution ring (key, caps, `ATTR_FIELDS`, `ATTR_RULE`, `attrRow`, `attrRowValid`, `appendAttrRows`, `attrSummary`, `attrRegistry`, the live and degraded envelopes); `FEES_RETRY_BLOCKS` 30; `new1m().meta` gains `lastAttr` and `firstBlock`.
- `api/cron/record.js`: the attr part between the block and fees parts, `attr=` on the log line and `attr` in the response, the fees catch-up, and the header.
- `api/feeds.js`: `src=blockattr`.
- `api/_tests/verify-viewkey.mjs` (new, 15 cases) and its step `Gate: view-key prover` in `.github/workflows/ci.yml`.
- `api/_tests/verify-record.mjs`: 118 → 148 cases.
- Stamp commit: `app/src/data/siteVersion.ts`, `handoffs/LOG.md`, this file.
registry (id · enabled · source · checked · a·G==A), all at version 1:
- `supportxmr` · enabled · null · null · yes
- `hashvault` · enabled · null · null · yes
- `moneroocean` · enabled · null · null · yes
- `xmrpoolEu` · enabled · null · null · yes
- `ownblock` · enabled · null · null · yes
sources (id · found or not · what was tried) and any entry disabled (id · why): none found, none disabled. The session's network policy refused all five pool sites (HTTP 403 from the proxy, not from the pools), and its GitHub access covers this repository only, so no pool repository could be read either. No link was guessed: `source` and `checked` are null everywhere, for L2 to add in a later registry version.
cases in verify-viewkey (name · the probe that failed it): 15, all green. 163 mutants on isolated copies: 157 red where expected, 6 that nothing can turn red (§8). Probes per case, one or two of several:
- V0 registry data (extra) · a name, a flag or the version changed; `deepFreeze` freezing nothing
- V1 Keccak-256 · padding byte `0x01` → `0x06` (SHA3)
- V2 Ed25519 · the base-point product reduced mod ℓ+1
- V3 address decoding · network byte 42 accepted; the checksum compared on 3 bytes
- V4 registry gate · the `a·G == A` compare removed; one key digit flipped
- V5 real blocks 3,832,930 / 932 / 907 / 971 · cofactor 4 instead of 8; the spend key not added
- V6 block 3,832,929 proves to nobody · neither the key nor the view tag compared
- V7 block 3,832,926 is `p2pool` / `shape` · the shape reported as `viewkey`
- V8 1,000 seeded cases, view tag against full derivation · the view tag not compared; varint 128 encoded in one byte
- V9 malformed input · `y >= p` accepted; a length byte of `0x80` accepted
- V10 a P2Pool-shaped coinbase holding a proving output is `shape` only · the shape branch removed; the authorship rule removed
- V11 two outputs name only a `coinbasePayouts` pool · two outputs treated like one; `coinbasePayouts` ignored
- V12 enabled flag and wallet windows · disabled entries name blocks; `until` made inclusive
- V13 no view key in any proof · the key added to a proof
- V14 cost under 60 ms a block · 25 extra derivations per wallet (mean 108.78 ms)
cases in verify-record (name · the probe that failed it): 148, all green. 127 mutants and an unmutated control: 125 red, 2 that nothing can turn red (§8). New cases:
- AT1 row order and values from six real proofs · `nonce` and `mm` swapped; `ATTR_MAX` 241
- AT2 `attrRowValid` refuses each broken column · a null wallet on a `viewkey` row; a `shape` row with one output
- AT3 append only, capped at the front · a cap at the back; an equal height allowed
- AT4 summary · invalid rows counted; `byPool` a plain object
- AT5 one block, one row, `attr=1`, written before the 1-minute blob · written after it; judged with the run's clock
- AT6 a `pool: null` row and a `shape` row · the 8-tag cut removed; the last eight tags kept
- AT7 an unreadable miner transaction gives no row, `attr=skipped` · a guessed `pool: null` row
- AT8 zero node calls, only `blockAnswers` heights · the part asks the node
- AT9 never re-judged · a stored row replaced; `rv` always 1
- AT10 a wrong-shape or unreadable blob is `failed`, 500, never overwritten; pool minute and block rows still written · the blob treated as empty
- AT11 a failed write answers 500 and the hint stays · the hint advanced anyway
- AT12 a minute with no new block costs one read and one write · the part always reads the store
- AT13 refused tip, a record ahead of the blocks, the 40 s start limit · the refusal removed; the limit removed
- AT14 the log line, and no view key anywhere · `attr=` missing
- AT15 production's store from before this change runs cleanly · `meta.lastAttr` never stored
- AT16 the live feed · each rule line edited, one at a time; the write token used; `stale-while-revalidate` dropped
- AT17 the degraded feed, and unknown keys → 400 · the degraded body cached at 60 s; an extra key accepted
- AT18 no view key or wallet list in the feed's bytes · `viewKey` left in the registry projection
- Q1 three silent runs, then oldest first, two a run, no gap · the old newest-first window; `17b4690`'s job
- Q2 a node failure on the oldest height stops the part there · counted as a pass; the part goes on to the next height
- Q3 asked again at 30 blocks below, passed at 31 · limit 29; limit 31
- Q4 a block that cannot give a row is passed at once · a pass treated as a retry; the cursor set to the last row written
- Q5 a pruned, partial or in-pool answer is asked again, never half a row · counted as a pass
- Q6 nothing below the block record's oldest row is read · the floor ignored; an unknown floor read as 0
- Q7 at most two rows a run, no blob write on a run that only passed, no call after 30 s · three a run; the end check removed
- Q8 after an operator's reset no height is lost · the fees hint kept; the attr hint kept
- Q9 an old second height cut by the run's time limit is not passed · the first-height condition removed
- Q10 a failed first try with no cursor is asked again · no cursor kept; the cursor on the failed height itself
- Q11 a record started over is re-anchored by whichever run finds it · the "no hint at all" condition dropped; the "below the hint" condition dropped
- Q12 a damaged newest fee row holds the cursor, and a refused tip re-anchors nothing · `meta.lastBlock` not corrected; re-anchored on a refused tip
assertions changed (gate · check · why): all in `verify-record`. No check was loosened. 26 of the 118 earlier cases changed, as listed; the other 92 are byte-identical.
- The new token and hints, on every shape that lists them: X3 (`new1m().meta`), K5 (`meta`), J5, K1, K7, K8, K11, M10 (the response gains `attr`), J8, K10, M11 (the log line ends `attr=`), and J5, K1, K8, K11, M1 (the attr key among the store reads).
- Oldest first, by Part C:
  - K2, K17: the fees part's own `get_block` calls now follow the block part's.
  - M2 (renamed): the OLDEST two pending heights, also at 3, 9 and 150 behind. A damaged newest fee row 7 above the block record now reads `notdue` with no node call, where it read `skipped`.
  - M14, N2: the deadline cases name the oldest height.
- Pass at once, by Part C: N1. A block claiming 2,001 ids now moves `meta.lastFees` past it, where the cursor used to stay.
- The floor, by Part C: M8. With no known floor the first quiet minute is `fees=skipped`, and the next new block starts the record; it used to be `fees=1` at once.
- Fixture only, same expectations: K15 and K18 gain a matching newest fee row; M4, M10, M13, M14, N2, N3, N5 and N6 gain a floor.
why fees=skipped on a slow run (the condition, with the line): at `17b4690`, `api/cron/record.js:729-730`: `if (written.length === 0) { fees = 'skipped'; // nothing built (or nothing new)`.
- The part had started and read its blob, but its first pending height gave no row, so the loop stopped with nothing to write. A node call may take 6 s, and 12 s across the cascade, so a run of 5.6 to 13.1 s is one where `get_block` or `/get_transactions` came late, short or not at all.
- The other branches do not fit those eight runs. `:618` (no fee floors) cannot happen beside an appended pool sample. `:620` (the 25 s start limit) needs a run that was already 25 s old. `:614` (a refused tip) comes with `blocks=failed` and a 500.
- The five runs with no pool list kept the initial value at `:425`: the part needs the pool read's fee floors.
- The skip itself was right, because a row is complete or absent, and it was not loosened. The loss came from -23's newest-two window, which never went back. The same line is now `:1128`, and a height skipped there is asked again on the next run.
security-auditor result: no finding of Medium or higher in any round, so none is open.
- Full audit of `_viewkey.js`, the attr part, the feed and Part C: 0 Critical, 0 High, 0 Medium, 10 Low, 5 Info (F1–F15).
- Re-check after the first corrections: one Low, fixed.
- Re-check of the final code: two Low, two Info. Every disposition is in §8.
- Beside the audit, the lead sent four adversarial reviewers at the same code. They rated two findings Medium: an operator's reset could lose up to 31 fee rows (FD-1), and a slow minute could lose rows from a deep backlog (FEES-1). A sceptic reproduced both and rated them Low. Both were fixed before the first code commit (Q8, Q9).
gate re-judgment (who · verdict): the lead, in place of `director-quality` (flat mode, no director was spawned). PASS.
- The lead read both gates in full, checked §2's proofs and the registry with a separate script, and ran 56 mutants of its own on isolated copies beside a green control: 54 red, 2 that nothing can turn red (§8).
- Four assertions were added because the lead's first mutants survived: the block's timestamp against the run's clock, a pass after the last row, the literal rule lines, and `attrRegistry` itself.
- Every new or changed assertion was seen to fail once. For four of them (Q11 a, b, c and Q12 g, each a check of the test's own setup) the broken subject was the setup, not the code. Commit `a3bb9e2`'s message says "the code it judges" for all; this is the exact version.
budget (CPU per block measured · store commands · blob size at the cap):
- CPU for five entries, on the one-output vector that proves to nobody (every entry is tried): 3.8 to 4.6 ms a block once warm, and 25 to 36 ms for the first block of a fresh process, where the compiler and the registry check are included. The limit is 60 ms. The gate's V14 read 3.6 to 4.9 ms on a quiet machine and 7.0 ms on a busy one.
- Many outputs: only `coinbasePayouts` pools are judged there, and the view tag rules most outputs out. 40 outputs cost about 2 ms and 256 about 5 ms. A made-up block of 256 outputs WITHOUT view tags costs 54 to 104 ms, once. That one is over 60 ms, but the chain has required view tags since 2022, so only a lying node could serve it. More than 256 outputs are not examined.
- Store: +1 GET and +1 SET on a run with a new block, about 43,200 commands per 30 days. The recorder's total is about 226,000. A minute with no new block and no fee height pending still costs one GET and one SET; a pending fee height adds one GET a minute.
- Blob: 10,908 bytes at 240 rows, about 471 MB of store traffic per 30 days.
- Node: the attr part makes no call. A caught-up fee row costs one extra `get_block`. A height the node never answers is asked for about an hour: about 120 calls for an ordinary block, at most about 1,260 for one of 2,000 transactions.
gates (name · result), on `a3bb9e2`'s tree and again with this stamp in place:
- `typecheck` 0 · `build` 0 · `verify:static` 0 · `verify:bundle` 31/31.
- `api/_tests` (15): bounded ✅ · codebase 39/0 · cors 25/0 · feeds ✅ · history ✅ · markets ✅ · nodehealth ✅ · nodes 106/12 fixtured/1 skipped/0 · queue 30/0 · record 148/0 · releases-pipe 83/0 · status 33/6 fixtured/0 · tx-parse ✅ · viewkey 15/0 · x 73/0.
- Offline app gates (6): tiers ✅ · cbpending 27/0 · stale ✅ · confirmations ✅ · txdetail ✅ · feedcache ✅.
- CI on `a3bb9e2`: all eight checks green. On the stamp commit: see the pull request.
bundle (before → after): 0 B from the code. Before the stamp, all 213 files of `app/dist` were byte-identical to a build of `origin/main`.
- The stamp changes the version label only, 252 → 254. Every raw size stays the same (1,335,577 B of JS) and `verify:bundle` is 31/31.
- Compressed sizes move by −1 to +16 B a route, because the new label renames the hashed files. `/learn` is now 15 B under its ceiling, so a later stamp could turn that gate red with no code change at all.
deps added: none.
deviations from spec:
- `meta.firstBlock` is a new hint in the 1-minute blob. Part C needs the block record's oldest row as its floor, and reading the blocks blob for it every minute would break the one-read quiet minute. Until a run has read the blocks blob the floor is unknown and the fees part answers `skipped`; production is in that state until the first new block after the deployment.
- `meta.lastFees` is now a cursor. It may sit above the newest fee row, because a passed height moves it without a row.
- A height is passed for age only when a run BEGAN with it. The spec says "once it is more than 30 blocks below". Taken literally, every second height of a deep backlog was passed on a slow node, although no call for it had failed.
- The re-anchor rule. When a run finds the block record started over (a first start, an operator's reset, a 1-minute blob with no hint), it sets the fees cursor just below the oldest recorded block and clears `lastAttr`. Without it a reset could cost up to 31 fee rows. Only a run whose tip is not refused does this, so a node's answers alone cannot trigger it.
- With no cursor yet, a failed first try leaves the cursor just below that block, so it is asked again. -23 moved on and lost it.
- The newest stored fee row's height is the cursor whether or not the row is valid, because the append rule compares with that height. Otherwise one damaged row made the part read the same two blocks every minute for ever.
- `tags` is cut to the first eight instead of refusing the row, because a readable coinbase must get a row. Rule line 4 ends "at most the first 8 tags are kept."
- A coinbase of more than 256 outputs that is not P2Pool-shaped gets no row. It bounds the work of a hostile answer.
- An answer over the byte limit cannot be told from a node failure without an edit to `api/xmr.js`. Such a block is asked again for 30 blocks and then passed, so later fee rows wait about an hour behind it.
- Fix rounds: there is no fix commit. All corrections were made in review, before the first code commit, in three rounds. L2 may count them differently, since §4 allows two.
scope sweep: `git diff origin/main HEAD -- api/xmr.js api/_queue.js vercel.json` prints nothing. Only the eleven allowed files changed. Each view key is found in `api/_pool-keys.js` and this handoff only; the gates import the registry.
NOTES (for the block-detail handoff and for the V7 page: what each will read):
- Both read `/api/feeds?src=blockattr`. `rows` are arrays in the order of `fields`: height, pool, evidence, wallet, outputs, tags, nonce, mm, rv. Join to `src=blockrecord` and `src=blockfees` on height.
- For a block older than the ring (about 8 hours) the block-detail route can call `proveCoinbase(minerTx, headerTimestamp, POOL_KEYS)` itself. It needs only the `get_block` answer it already has. Allow about 4 ms, and 25 to 36 ms on a cold start.
- `pool: null` means "not proven", never "solo". `p2pool` with evidence `shape` is inferred from the form of the block, not proven by a key, so its wording must differ from `viewkey`.
- `registry` gives name, site and address by id. `source` is null for now: show nothing, not a guess. `summary` covers only the rows in the ring.
- A block row can exist with no attribution row (an unreadable miner transaction, or a failed attr write). Show no attribution for it.
- A fee row that was caught up late is sorted into tiers by the node's fee floors at the moment the row was made (`r0`..`r3`), not at the block's own time. A page that compares tiers over time must read `r0`..`r3` with the row.
- When `source` is set one day, render it only if it is an https link: the feed does not check its form.
- The proof is as honest as the node's `get_block` answer, which is not checked against the block's hash. Because the keys are public, a lying node could serve a made-up block that "proves" any listed pool. That belongs to the tip-verification handoff.
- After an outage the fee ring can hold heights the block record does not have, because the block part records only the newest three. Expect either side of a join to be missing.
- The fee ring can hold gaps by design: a block of more than 2,000 transactions, or one the node never served in full.
open questions (none blocks the merge):
- After a long outage the fees part walks the whole gap, oldest first, two heights a run. That is the letter of Part C, and it keeps the newest fee row behind for a while: in simulation an 800-block outage took 532 minutes to catch up, and rows older than the ring are built only to be dropped. Starting no lower than `lastBlock - 239` would bound that to about 2 h 40 min. Change it?
- Anyone can add a dust output to a `coinbasePayouts` pool's address and be named as that pool, or pad the extra field so that a P2Pool block is not P2Pool-shaped. Both follow from the authorship rule as ruled. Accept it for `ownblock`, or require the largest output?
- Two Low findings on the fees cursor are deferred, each with a suggested fix (§8, Sec-F2 and Sim-F2). One of them is new with this change. Fold them into the tip-verification handoff?
- The links for `source`, once somebody with open network access has checked the pairs.

## 8 · LOOP FEEDBACK

2026-12-21, revolution 1. No `QUESTION:` was returned and nothing was blocked.

**Fix rounds.** No fix commit. Every correction came out of review, before the first code commit. Counts by round:
- Round 1 · the security audit · 15 findings (10 Low, 5 Info) · 3 fixed, the rest accepted or deferred. The lead's own reading added four assertions.
- Round 2 · four adversarial reviewers, and two sceptics who tried to refute them · 8 findings (2 Medium by the finder, re-rated Low by the sceptic; 6 Low) · all fixed.
- Round 3 · the re-audit and a simulation of round 2's fixes · 12 findings (4 Low, 7 Info, 1 found while fixing) · 11 fixed, 1 left to L2.
- Final check of round 3's code · 7 findings on behaviour (4 Low, 3 Info) and 12 comments that did not match the code · no change to behaviour, the comments corrected.

**The final check was not clean in the strict sense.** It returned no user-visible finding, but its four Lows have fixes that would change how the job behaves, and the cap of three rounds was reached. They are accepted or deferred below, not fixed. A further round would probably find more rare double faults in a damaged or reset store. On a healthy store, and after a single failed read, write or node call, no lost row was found. A store that hands back an older copy of the fees blob can lose one (Sim-F2).

**Briefs that were wrong or thin (the lead's).**
- The recorder brief said "more than 8 tags: no row". The handoff gives every readable coinbase a row. CORRECTED: the first 8 are kept.
- The test brief reused ids the audit cases already had. CORRECTED: the new cases are AT1–AT18.
- The test brief did not ask for the rule lines to be pinned as literals, so an edited sentence passed. CORRECTED: pinned.

**Where the handoff was silent** (each settled as §7 "deviations" says).
- How a quiet minute knows the block record's oldest row without a second store read.
- What a first run does when its one height fails, or when its fees part never gets to run.
- What the hints do when the block record is started over, and when the resetting run's own last write is lost.
- Which height is the cursor when the newest stored fee row is damaged.
- Whether a height cut by the run's own time limit counts as "the node cannot answer". Read as: only if the run began with it. One case stays with the letter of the spec: a FIRST height more than 30 blocks old that a run cannot finish before 30 s is passed.

**Assumptions returned by the workers.** ACCEPTED, except the tag rule and the four surviving mutants (both CORRECTED, above and in §7). Pinned by the gate although the handoff does not say it: the first transaction key and the first extra nonce win; `enabled` and `coinbasePayouts` count only as the boolean `true`; more than 100,000 outputs is unreadable even for the shape form.

**Round 1 · the security audit** (`api/_viewkey.js`, `api/_record-core.js`, `api/cron/record.js`, `api/feeds.js`).
- F1 · Low · a dust output to a `coinbasePayouts` address names that pool, and a padded tag order evades the shape rule · DEFERRED to L2, open question in §7.
- F2 · Low · a coinbase of nine or more tags gave no row · FIXED, the first 8 are kept.
- F3, F4 · Low · the feed does not re-check `updatedAt` or the row count of a damaged blob · DEFERRED, the older pattern of every ring.
- F5 · Low · a damaged newest row that still has a number for its height stops new rows until the chain passes that number, with a 200 · DEFERRED for the attribution ring, the same older pattern. Round 3 settled the fee ring.
- F6 · Low · an attribution row can exist where the block row was refused or not written · ACCEPTED, the spec judges the answers the block part fetched.
- F7 · Info · a failed attr write is not filled in later · ACCEPTED, by the spec (no back-fill).
- F8 · Low · the header did not say how retries multiply node calls · FIXED.
- F9 · Low · the walk after a very long outage · DEFERRED to L2, open question in §7.
- F10 · Low · the attr part may start until 40 s · ACCEPTED, the block part has the same exposure.
- F11 · Low · an entry the registry gate drops gives `null` rows without an alarm · ACCEPTED, CI reds first (V4).
- F12 · Info · `miner_tx.vin[0].gen.height` is not compared with the height · DEFERRED to the tip-verification handoff.
- F13 · Info · an odd node answer can pass a height for good · FIXED in the header.
- F14 · Info · the cost of a hostile 256-output coinbase · ACCEPTED, figures in §7.
- F15 · Info · older than this change, except that `source` is not checked for https · carried to §7's NOTES.

**Round 2 · the adversarial review.**
- The prover: 29,670 primitive and 3,000 decision comparisons against an independent Python reference, no difference. The attr part: 27,660 runs side by side with `17b4690`, no difference in the other parts.
- FD-1 · `api/cron/record.js` fees cursor · Medium, re-rated Low · an operator's reset could lose up to 31 fee rows, because the old hint outlived the record · FIXED, Q8.
- FEES-1 · `api/cron/record.js` age rule · Medium, re-rated Low · every second height of a deep backlog was passed on a slow node · FIXED, Q9.
- FEES-2 · `api/cron/record.js` first run · Low · a failed first try lost its height; `17b4690` did the same · FIXED, Q10.
- FD-2 to FD-5 · `api/cron/record.js` header · Low · sentences that did not match the code · FIXED.
- FD-6 · `api/_viewkey.js` header · Low · the steps were not listed in the order the code runs them · FIXED.

**Round 3 · the re-check of those fixes** (all in `api/cron/record.js`).
- Sec-F1 · Low · one damaged newest fee row above the cursor made the part read the same two blocks every minute · FIXED, Q12.
- S2-1 · Low · a reset whose own 1-minute write was lost could still lose rows · FIXED by the re-anchor rule, Q11.
- S2-2 · Low · a first start or reset whose fees part did not run lost its first rows · FIXED, Q11.
- Found while fixing · a first start whose fees part was skipped AND whose 1-minute write was lost · FIXED, Q11.
- S2-3 · Low · the walk after a long outage · left as the spec says, open question in §7.
- S2-4 to S2-10 · Info · header sentences · FIXED.

**Final check of that code.** Security: re-read and attacked again. Simulation: 10,000 random histories, 449,818 runs of the job against an independent model, no disagreement; 14 broken copies of the job were all noticed. 108,592 single runs side by side with `17b4690`: the pool, chain, block and day records are the same, except that a wrong `meta.lastBlock` is now corrected.
- Sec-F1b · Low · with three separate damages at once, `meta.lastFees` can be stored negative; it reads back as "none", heals by itself, and no feed serves it · ACCEPTED.
- Sec-F2, the same as Sim-F3 · Low · a newest fee row whose own height is damaged, together with a lost hint: heights are read again and stored twice · DEFERRED to L2. Suggested fix, untested: the cursor is the highest of that row's key, the newest VALID row and a trusted hint, with the refusal still on the row's key.
- Sim-F1 · Low · a reset, its 1-minute write lost, and an old hint up to 30 above the next tip: some fee rows are lost for good. `17b4690` loses more in the same case · ACCEPTED, the header now says so.
- Sim-F2 · Low · if the store hands back an older copy of the fees blob, one fee row is lost. **`17b4690` read that height again, so this is new with the cursor** · DEFERRED to L2. It needs a copy at least a minute old. Suggested fix, untested: keep the newest written height in `meta`, and do not write over a blob that ends below it unless the record was reset.
- Sim-F4 · Info · a reset while the hint is 1 to 30 above the tip, then a lying node with a low tip · ACCEPTED, `17b4690` loses more, and the header says to reset only once the tip is honest again.
- Sec-I1, Sec-I2 · Info · what a store with lasting damage does: bounded, and as documented · ACCEPTED.
- The 12 comments (11 in `api/cron/record.js`, 1 in `api/_record-core.js`) were corrected, and the change was proven to be comments only by comparing the minified code before and after.
- The earlier simulator had flagged 49 histories with a missing fee row. Each was traced to its end: 27 begin from an artificial hint above the chain; 15 lose nothing; 1 loses nothing from its reset (its later gaps are the floor rule under the tracer's fast chain); 1 is the first-run rule for a store with block rows and neither a hint nor a fee row; 1 is Sim-F1's class and 4 are Sim-F4's.

**Mutants that nothing can turn red.** Prover gate: the special case for multiplying by zero; the 95-character check, the 69-byte check, and both together (the block table and the checksum still refuse); a `typeof` check that `isSafeInteger` repeats; a comment-only control. Record gate: `firstBlock` preferred over the floor just read (equal by then); the "no usable row" condition when null compares as 0. Lead: "the attr part judges a height it already has" (the append rule refuses it too), and a negative cursor at height 0 (not reachable on this chain).

**UNVERIFIED.** The new parts against a live node, the live store, and the two new modules inside a deployed function. The preview shows only the last of these, and only through the feed. The node behaviours the recorder relies on were taken from the handoff, not from monerod's source.
