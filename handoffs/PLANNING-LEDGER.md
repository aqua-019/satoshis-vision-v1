# Planning ledger

One line per entry, append-only. L2 drafts, the lead commits. A handoff cites ids; sessions read the cited lines.
To change an entry, add a new one that names the id it replaces.

Ids: `I-` invariant (testable) · `R-` ruling · `D-` decision · `O-` open call, for Aqua.
Form: `R-01 · YYYY-MM-DD · <text> · source <§8 round | chat | PR>`

## Ground rules (no scenario or handoff changes these)

- I-01 · 2026-12-21 · No private key or seed phrase exists in the repo, the build output or the logs · source stack v6
- I-02 · 2026-12-21 · Payment state shown to a user comes from the server, not from client polling alone · source stack v6
- I-03 · 2026-12-21 · Builds and tests run on testnet or stagenet unless a handoff names mainnet · source stack v6

## Entries

- R-01 · 2026-12-21 · A handoff closes inside its own pull request, with no second one just to close it · source Aqua, 2026-12-21
- R-02 · 2026-12-21 · I-03 covers anything that sends, receives or signs. Read-only mainnet node queries and mainnet block fixtures are allowed in this repo · source Aqua, 2026-12-21
- R-03 · 2026-12-21 · Sessions push their own branch and open the pull request without asking · source Aqua, 2026-12-21
- R-04 · 2026-12-21 · Aqua merges pull requests and promotes production himself · source stack v6
- R-06 · 2026-12-21 · A pool's published view key may sit in the repo: it cannot spend, so I-01 does not cover it. Every other private key stays out. The site links to the pool's page instead of showing the key · source Aqua, 2026-12-21
- R-07 · 2026-12-21 · The repo is public: at-words go in backticks, and no other project of Aqua's is named in a handoff, commit or pull request · source stack brief rev 4
- R-08 · 2026-12-21 · Live data is never emulated or simulated. Simulators carry the MODEL tag · source Aqua, 2026-12-21
- R-10 · 2026-12-21 · FCMP++ reads "no date set". Any timing is an estimate from the Updates page data, all sources, refreshed at least every 6 hours · source Aqua, 2026-12-21
- R-11 · 2026-12-21 · V7 desktop text is 12 px or larger · source Aqua, 2026-12-21
- I-04 · 2026-12-22 · While at least two honest nodes answer, a pool read returns a list within 13 s (its 12 s budget and the last answer), whole or marked partial · source Aqua, 2026-12-22
- I-05 · 2026-12-21 · A count shown or stored as a total covers everything it names. A partial read is marked partial, or not stored · source Aqua, 2026-12-21
- I-06 · 2026-12-21 · Every block a node can still serve gets a row in the block record while it is inside the record's 720 blocks · source Aqua, 2026-12-21
- I-07 · 2026-12-22 · A pool is called whole only when no two other nodes contradict its size. While a second node answers, a size that nobody confirms is marked as a part · source Aqua, 2026-12-22
- I-08 · 2026-12-22 · While three nodes answer and two agree, a height the site shows or works from is one that two nodes give, within two blocks · source Aqua, 2026-12-22
- I-09 · 2026-12-22 · A new block is on the page at the first height check after the block list holds it · source Aqua, 2026-12-22
- I-10 · 2026-12-22 · A pool named only by its own block list is never shown, stored or counted as proven · source Aqua, 2026-12-22
- R-12 · 2026-12-22 · The server may read the public block lists of pools and of P2Pool's observers, at most every five minutes. A visitor's browser never does · source Aqua, 2026-12-22
- R-13 · 2026-12-25 · The facts on the Updates page come from the file in aqua-019/irishupdates and go live without a person's review once they pass the server's checks. A file that fails leaves the last good one in place · source Aqua, 2026-12-25
