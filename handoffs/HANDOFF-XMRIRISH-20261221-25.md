---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-25
branch: claude/dreamy-volta-1ase5h
target: main
status: in_progress
archived: false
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

- [ ] `verify-viewkey.mjs` passes every case in item 8 by name, each shown failing once on a broken subject.
- [ ] `verify-record.mjs` passes every case in item 9 by name, each shown failing once on a broken subject; its earlier cases are green or changed on purpose and listed in §7.
- [ ] `git diff origin/main HEAD -- api/xmr.js api/_queue.js vercel.json` prints nothing.
- [ ] `git diff --name-only origin/main HEAD` lists only: `api/_viewkey.js`, `api/_pool-keys.js`, `api/_record-core.js`, `api/cron/record.js`, `api/feeds.js`, `api/_tests/verify-viewkey.mjs`, `api/_tests/verify-record.mjs`, `.github/workflows/ci.yml`, `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and this handoff.
- [ ] `grep -rn` for each of the five view keys finds it only in `api/_pool-keys.js`, the test fixtures and this handoff.
- [ ] `typecheck`, `build`, `verify:static`, `verify:bundle` (0 B delta), every `api/_tests/verify-*.mjs` and the six offline app gates: green.
- [ ] `security-auditor` returned no open finding of Medium or higher, and the gate re-judgment is recorded.
- [ ] §7 complete, including which entries are enabled and where each source is.
- [ ] Pushed, the draft pull request into `main` open, the stamp commit pushed, CI green on the latest commit.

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

status:
archived-closed:
pr (into main):
branch (the session's):
commits:
base SHA (main):
node version(s):
files added or changed:
registry (id · enabled · source · checked · a·G==A):
sources (id · found or not · what was tried) and any entry disabled (id · why):
cases in verify-viewkey (name · the probe that failed it):
cases in verify-record (name · the probe that failed it):
assertions changed (gate · check · why):
why fees=skipped on a slow run (the condition, with the line):
security-auditor result:
gate re-judgment (who · verdict):
budget (CPU per block measured · store commands · blob size at the cap):
gates (name · result):
bundle (before → after):
deps added:
deviations from spec:
scope sweep:
NOTES (for the block-detail handoff and for the V7 page: what each will read):
open questions:

## 8 · LOOP FEEDBACK

<entries, dated, minimal context>
