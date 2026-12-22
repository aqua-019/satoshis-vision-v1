# Scenarios

One block per stress or acceptance case. Every field is filled before a row is released: an empty field blocks it.
Status: UNRUN · ROUND n OF 3 · EXECUTED · WAITING · NOT CONVERGING · RULED. Run statuses are copied from §7; RULED comes from §8.
`EXECUTED` means the row failed before the fix and passes now, with both runs shown.

<!-- Copy this block per row:

### S-01 · <name>
- status: UNRUN
- invariants: I-..
- failing side: <fails on main, or a named mutation probe>
- break: <how the stress is produced>
- target: local | preview
- reach route: verify skill -> <route a real user takes>
- widths and languages: <...>
- numbers: <measure at start, threshold, end of range>
- pins: <old values grepped in tests>

-->

### S-01 · A very large pool, on a fresh or a warm server
- status: RULED · 2026-12-22 · Aqua accepted the open case as a known limit; S-04 closes it
- invariants: I-04
- failing side: fails on main at 0a53b0e. At 4 MB/s every read has no list at 1,040 and 1,600 light transactions and at 170 heavy ones. With five fast nodes every read has no list at 170 heavy ones, and pulls 108 MB
- break: readPool against five simulated nodes. Slow: one that never answers, one restricted, three honest, a fresh module load per read. Fast: five honest at 12 MB/s, one module load. Light is 1,500 bytes a transaction, heavy 9,500. Whole list 5.4 answer bytes per transaction byte, a batch 9.7, 150 ms to the first byte, a truthful content-length
- target: local
- reach route: verify skill -> /live/mempool, on the built site with that answer behind /api/xmr/*
- widths and languages: 390 and 1440 px; English, the only language
- numbers: reads with no list, of 12. Slow at 3, 4 and 5 MB/s with 1,000, 1,040 and 1,600 light and 162, 170 and 250 heavy; fast with 170 and 250 heavy. Now at 4 MB/s: none, all, all, none, all, all; fast: all, all. Pass: none at every point, each read within 13 s, a partial list says it is partial, and no fast read pulls more than 30 MB
- pins: verify-bounded.mjs:55 (the 8 MB cap) and its count of the places that name it · verify-tx-parse.mjs L5 and L6 (the second over-cap answer is the last whole-list call) · L12 to L14 and L18 (batches) · L19, L20 and L23 (whom the fallback asks, in what order)

### S-02 · A pool with more transactions than the fallback reads
- status: EXECUTED · 2026-12-22 · XMRIRISH-20261222-29 · #260 · 2,500 pending: 1,000 shown and stored -> 2,500 shown, marked as a part, nothing stored
- invariants: I-05
- failing side: fails on main at 0a53b0e. 2,500 pending transactions are stored by the recorder and sent to the page as 1,000, with nothing in either that says partial, and the audit's snapshot calls the part whole
- break: three simulated nodes whose whole list is over 8 MB, so the read goes to ids and batches, which stop at 1,000 ids
- target: local
- reach route: verify skill -> /live/mempool, and the newest sample of /api/feeds?src=poolrecord
- widths and languages: 390 and 1440 px; English, the only language
- numbers: the total stored and the total shown, at 1,000, 1,040 and 2,500 pending. Now: 1,000 each time. Pass: 1,000 at the first point; above it the true total, or marked partial, or no sample
- pins: verify-tx-parse.mjs L12 (1,000 of 1,100 read) · verify-queue.mjs Q23 (every field of the /api/xmr/mempool answer) · verify-record.mjs P1 (the 14 numbers of a pool sample)

### S-03 · Several blocks at once after an outage
- status: EXECUTED · 2026-12-22 · XMRIRISH-20261222-29 · #260 · 8, 90 and 200 blocks missed: 5, 87 and 197 without a row -> 0
- invariants: I-06
- failing side: fails on main at 0a53b0e. Of 8 new blocks, 5 never get a row. On production, 3,832,972 and 3,832,973 have none
- break: every node call of the recorder fails while n blocks are mined, then answers again; one-minute runs follow, with a new block every second run for n = 90 and 200
- target: local
- reach route: verify skill -> /api/feeds?src=blockrecord, the feed the V7 mempool page reads
- widths and languages: a feed, so none apply; English field names stay as they are
- numbers: blocks that never get a row, for n = 3, 4 and 8, then 90 and 200. Now: 0, 1 and 5, then 87 and 197. Pass: 0 each time, within four runs for the first three, within 45 and 100 for the last two, and no run answers 500
- pins: verify-record.mjs K2, K4, K17, M1, N6 and AT8 (the newest three first, and the jump guard)

### S-04 · One node is wrong about the pool
- status: EXECUTED · 2026-12-22 · XMRIRISH-20261222-30 · #262 · wrong total called whole, of 540 reads a point: 193, 104, 305, 228 -> 0, 0, 0, 0; honest reads with no list 77 -> 67 of 2,160
- invariants: I-07, I-04
- failing side: fails on main at 1befb3e. With one of six simulated nodes wrong, 193 of 540 reads of a light pool and 305 of 540 of a heavy one give a wrong total and call it whole
- break: readPool against six simulated nodes on a virtual clock, a random mix of fast, slow, restricted and dead ones, one of them wrong about the pool. Three fixed seeds, 60 sets of nodes each, three reads a set. Then the fixed cases of the follow-up to S-01
- target: local
- reach route: verify skill -> /live/mempool and the footer, on the built site with that answer behind /api/xmr/*
- widths and languages: 390 and 1440 px; English, the only language
- numbers: reads that call a wrong total whole, of 540 a point. Light, light with a block, heavy, heavy with a block. Now: 193, 104, 305, 228. Pass: 0 at each. With honest nodes, reads with no list: now 77 of 2,160 over the four points. Pass: no more than 77, and no read over 13 s
- pins: verify-tx-parse.mjs L and S cases (who is asked, in what order) · verify-queue.mjs Q23 and X3 (the answer's fields, and one read for all shapes) · verify-record.mjs K9b (no sample of a part)

### S-05 · One node is wrong about the height
- status: EXECUTED · 2026-12-22 · XMRIRISH-20261222-30 · #262 · one node 1,000 too high: +1,000 and 0 of 100 blocks listed -> 0 and 100, for one more question
- invariants: I-08
- failing side: fails on main at 1befb3e. One node 1,000 blocks too high moves the site's height by 1,000, and one that is 3 too high empties the block list
- break: getVerifiedTipInfo, then /api/xmr/tip and /api/xmr/blocks, against four simulated nodes of which one is 3 or 1,000 too high, 1,000 too low or 5 behind, asked first or second
- target: local
- reach route: verify skill -> /live/mempool, /live/network and the footer, on the built site with those answers behind /api/xmr/*
- widths and languages: 390 and 1440 px; English, the only language
- numbers: how far the height is off, and how many of 100 blocks are listed. Now: +1,000 and 0. Pass: 0 and 100, with at most one more question when one node is wrong and none when all agree
- pins: verify-tx-parse.mjs, the four height cross-check cases (two nodes only: the higher one, one height-mismatch line) · verify-record.mjs K17 (the jump guard)

### S-06 · The block list is behind the height
- status: EXECUTED · 2026-12-22 · XMRIRISH-20261222-30 · #262 · the new block: not on the page after 25 height checks -> on it at the first one after the list holds it
- invariants: I-09
- failing side: fails on main at 1befb3e. After one list without the new block the page does not ask again for up to five minutes
- break: the built site with a height that moves by one, and a block list that holds the new block only from the second request on, then only from the fifth
- target: local
- reach route: verify skill -> /live/mempool and /live/network
- widths and languages: 390 and 1440 px; English, the only language
- numbers: height checks between the list holding the new block and the page showing it. Now: more than 30. Pass: 1. With a list that never holds it: at most one pull a check, and no feed marked as failed
- pins: verify-tiers.mjs and verify-tiers-dom.mjs (a still height costs no pull) · verify-stream.mjs phase B (one render a pull)
