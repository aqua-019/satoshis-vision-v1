```
                         *#%%+%%%=*    *=%%%+%%#*
                       +##%%%+%##=#****#=##%+%%%##+
                      -****##=##*=**++**=*##=##****-
                    -:.:+**##=###=**++**=###=##**+:.:-
                *##**++:--#%%+%%%+%####%+%%%+%%#--:++**##*
               #%%##***##---@+@@@+%%%%%%+@@@+@---##***##%%#
              #%%%######%%@@---@@@@@%%@@@@@---@@%%######%%%#
              #%%%##*##%%%@@@@---@@@%%@@@---@@@@%%%##*##%%%#
               ####***##%%@@@@@@---@%%@---@@@@@@%%##***####
                =***++**#%%%%@@@@%%%##%%%@@@@%%%%#**++***=
                =***++**#%%%%@@@@%%%##%%%@@@@%%%%#**++***=
               ####***##%%@@@@@@---@%%@---@@@@@@%%##***####
              #%%%##*##%%%@@@@---@@@%%@@@---@@@@%%%##*##%%%#
              #%%%######%%@@---@@@@@%%@@@@@---@@%%######%%%#
               #%%##***##---@+@@@+%%%%%%+@@@+@---##***##%%#
                *##**++:--#%%+%%%+%####%+%%%+%%#--:++**##*
                    -:.:+**##=###=**++**=###=##**+:.:-
                      -****##=##*=**++**=*##=##****-
                       +##%%%+%##=#****#=##%+%%%##+
                         *#%%+%%%=* ###*=%%%+%%#*
                                    |##|
                                    |###
                                     ###|
                                     |##|
                                      ###
                                      |##|
```

# Satoshi's Vision Archive — xmr.irish

An educational site on Bitcoin's surveillance trajectory and Monero's privacy
architecture, rendered from live chain and market data.

**Live**: [xmr.irish](https://xmr.irish)

This file is not a contributor's map. It is a statement of how this site treats
the people who read it, and every claim in it names the thing in this
repository that enforces it — a file, a header, or a build gate. An ethos you
cannot check is a slogan.

---

## What this is

A teaching tool and a blockchain explorer at the same time. The explanations
sit beside the live chain they describe, so a claim made here can be checked
against the numbers on the same screen.

It is non-profit. There is nothing to buy, no account to make, no wallet to
connect. **The site is read-only and non-custodial: it holds no funds, takes
custody of nothing, and has no mechanism by which anything on it can move
money.**

---

## How this site treats you

Each row names the mechanism. Every one is in this repository.

| Claim | Mechanism, and where to check it |
|---|---|
| **While you are on it, your browser reaches no third party.** | `Content-Security-Policy: … connect-src 'self'` in `vercel.json`. The browser is *forbidden* to open a connection to another origin. Gated by `app/verify-origins.mjs`, which sweeps the source tree for off-origin fetches **and** drives the site in a real browser counting the requests that actually leave. The carve-out is the reader's own and is deliberate: CSP governs subresources and connections, not top-level navigation, so a link you choose to follow is a link **you** chose — and it carries `Referrer-Policy: no-referrer`, so the site you land on is not told where you came from. |
| **No analytics, beacons, tracking pixels, cookies, accounts or fingerprinting.** | None of it is in the tree, and `connect-src 'self'` means none of it could phone home if it were. There is no consent banner because there is nothing to consent to. |
| **No CAPTCHAs, bot challenges or interstitials.** | Absent by decision, permanently. There is no challenge code in this repository. The machinery that makes much of the web hostile to Tor is not here, and is not coming. |
| **Third parties never see you.** | Market data, repository activity and the public node census are fetched **server-side** by the functions in `api/`. Your address reaches CoinGecko, GitHub and the node census exactly never. Outbound links carry `Referrer-Policy: no-referrer`, so a site you open from here is not told where you came from. |
| **A link you share names what you were looking at, never who you are.** | Six things go in a query string, and each one names a public, impersonal thing: the mempool view (`?v=`, `app/src/pages/MempoolPage.tsx`), a block opened from the home ribbon (`?block=`, that file and `app/src/mempool/mempool-shared.tsx`), a peer brief or a protocol or a simulator (`?p=`, `TrustedPeersPage.tsx` · `SimulatePage.tsx` · `future/ProtocolPage.tsx`), a chart's time window (`?range=`, `MarketsPage.tsx`), a timeline event a market annotation links to (`?e=`, written by `pages/markets/annotations.tsx` and read by `pages/_education/Timeline.tsx`) — and a transaction you are tracking (`?tx=`, `mempool-shared.tsx`). Two more are read and never written, diagnostic knobs for anyone reproducing a render: `?tier=` (`design/deviceTier.ts`) and `?gov=off` (`design/useAnimationClock.ts`). **`?tx=` is the only one of the eight that names something of yours**, which is the whole reason this row exists: a link copied from a tracked transaction hands whoever opens it, and this site's own edge in that first request, the id of the transaction you were watching. That id already reaches this origin the moment you track it (`app/src/mempool/live-detail.ts` fetches `/api/xmr/tx/<id>`), and `Referrer-Policy: no-referrer` keeps it from any site you leave for. No name, no account, no session id, no identifier for the reader: there is none to put there. Gated by `app/verify-tracking.mjs` §2b, §7 and §8 for `?tx=`; the enumeration is checkable by opening the files beside each key, which is what this table is for. |
| **The fonts are local too.** | 12 `woff2` in `app/public/fonts/`. No CDN, no `fonts.googleapis`, no `fonts.bunny.net`. The count of third-party browser requests is zero and is gated at zero. |
| **It works with JavaScript off.** | Every static route is prerendered to real HTML at build time by `app/scripts/prerender.mjs`. Tor Browser at its Safest setting reads this site whole. Live data enriches a page; it is never the price of admission. Gated by `app/verify-nojs.mjs` and `app/verify-degraded.mjs`. |
| **No number is invented.** | See [Real values, or none](#real-values-or-none) below. |
| **Usable at 390px, with a 12px type floor at phone widths.** | At 720px and below — the query is `max-width: 720px`, so 720 is inside it — `styles-legibility.css` lifts the label token to 12px, and `app/verify-mobile.mjs` measures the **rendered** result at 390 and 320 on every route, carrying no class exemption and a planted 9px positive control so a pass cannot be vacuous. SVG text is measured separately, in the space the reader is actually in, and one route's chart labels are **bounded rather than exempted** — a new offender fails the build. Above 720px there is no rendered floor at all. The label token clamps at 11px, but many classes declare smaller sizes outright — and every class in the smallest band declares it through a `font:` shorthand, which a `font-size:` grep cannot see at all. Measured across all 18 routes at 1440, **232–256** HTML text-bearing elements render below 11px (the range is the two feed states), and the smallest is **9px**: a single `SOON` badge. Under 10px, all but four nodes are provenance badges at 9.5px — the labels that say where a number came from are nearly the whole population of the site's smallest text. `app/verify-legibility.mjs` gates the **source** — the token scale, inline `fontSize` literals, SVG `fontSize` attributes — rather than what a selector finally resolves to. |
| **Reduced motion stops the motion.** | `app/verify-reduce.mjs` loads 27 surfaces under `prefers-reduced-motion: reduce` and requires both that nothing is still `running` and that no SMIL element is present at all — SMIL is unreachable from CSS, so the only way to honour the preference is not to render it. Two limits the gate states about itself: it proves motion **stopped**, not that the frozen frame still says what the moving one did; and its mempool list is hand-copied at 6 of the 10 registered views. |

### Real values, or none

A figure on a live surface is one the site actually received, or it is an
em-dash. It is never a plausible guess wearing the clothes of a measurement.
When a feed degrades, the page carries the last good value and says
`STALE · reconnecting`; it never synthesises a replacement.

Randomness lives in three places in the code this site ships. Exactly one of
them can reach a figure you read, and that one is the carve-out:

- **`app/src/protocols/`** — the educational simulators, which are *supposed*
  to invent values and are labelled as doing so. This is the rule's one
  carve-out, and it is enforced from both sides: `app/verify-prng.mjs` strips
  comments, scans every `.ts`/`.tsx` file under `app/src/`, and asserts **zero**
  `Math.random()` call sites outside `src/protocols/` — plus a positive control
  that the exemption is load-bearing, so the check cannot pass by scanning
  nothing.
- **Retry backoff in `api/`** — `api/markets.js` and `api/coingecko.js` jitter
  the delay before re-trying a rate-limited upstream, so a fan-out of requests
  does not retry in lockstep.
- **Poll and retry jitter in your browser** — `usePolling.ts` and
  `useMarketHistory.ts` each draw one number from `crypto.getRandomValues` per
  client and lengthen their own schedules against it, so a thousand readers do
  not poll in lockstep. That is a real entropy source rather than the banned
  call: `verify-prng.mjs` bans the `Math.random(` literal and nothing else.

In the last two the random number is a count of milliseconds to wait before a
request. It reaches no rendered figure: the scheduled time is written to a
store, and the only surface that reads that store reads the `busy` boolean
beside it.

The one place a grep will find more is `app/legacy/`, the pre-v6 static site's
own simulators. That tree ships nothing — `app/tsconfig.json` includes only
`src`, nothing under `src/` or `scripts/` imports it, and none of its
identifiers appear anywhere in a built `dist/`.

### What is honestly still true

This site keeps no log of its own. It is served by a host that meters requests
the way any origin does, and edge caching collapses simultaneous readers into
a single upstream fetch. **So there are logs — the operator's view of them is
that a page was read, never who read it.** Anyone claiming a website generates
no records at all is describing something other than a website.

Your browser does store things locally: the last good market data, a
short-lived feed cache, and your own display settings. None of it identifies
you, and none of it leaves your machine.

---

## Security headers

Served on every path, from `vercel.json`. The policy is quoted in full because
paraphrasing it would cost you the ability to check it.

```
Content-Security-Policy: default-src 'self';
  script-src 'self'
    'sha256-oTrM0KhgKUwfZitx2kbwO+wUjkw+tJu/KjHO8ZWX4kg='
    'sha256-U3O2skDv9kUT3nchtlr36zU1I20QAFHVq8R5ZrUBjic='
    'sha256-YjFjEA8U0RKj72gIOQkEiwtm9bDTKhkYxauIiQiQfTk=';
  style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self';
  font-src 'self'; object-src 'none'; base-uri 'self';
  frame-ancestors 'none'; form-action 'self';

Referrer-Policy:            no-referrer
X-Frame-Options:            DENY
X-Content-Type-Options:     nosniff
Strict-Transport-Security:  max-age=31536000; includeSubDomains; preload
Permissions-Policy:         camera=(), microphone=(), geolocation=(), payment=()
```

`connect-src 'self'` is the load-bearing line. `script-src` drops
`'unsafe-inline'` in favour of the three inline script hashes above, which
`app/verify-csp.mjs` derives from built HTML and pins on every build.
`object-src 'none'` and `base-uri 'self'` close the plugin and base-tag
injection routes. `frame-ancestors 'none'` stops the site from being framed by
another origin (agreeing with `X-Frame-Options: DENY` for older browsers).
`form-action 'self'` prevents forms from posting off-site. `Permissions-Policy`
denies camera, microphone, geolocation and payment outright rather than leaving
them to default. There is deliberately no CSP violation reporting
(`report-uri`/`report-to`), because violation reports would send visitors' page
URLs to a collector.

To verify the live site rather than this file:

```bash
curl -sI https://xmr.irish | grep -i 'content-security-policy\|referrer-policy'
```

---

## Legal

### Purpose

**This site is for education and documentation only.** It explains publicly
available information about how two public blockchains work. Nothing on it is
an offer, a solicitation, or an inducement to do anything.

### Not advice

**Nothing on this site is financial, investment, legal, tax, accounting or
security advice.** It is not a recommendation to buy, sell, hold, mine, or
transact in any asset, and it is not a recommendation to use any wallet, node,
pool, exchange, service or piece of software mentioned on it. No content here
is tailored to your circumstances, because the site knows nothing about your
circumstances and is built so that it cannot. Consult a qualified professional
in your own jurisdiction before acting on anything you read here.

### No endorsement

Naming a project, protocol, service or organisation is documentation, not
endorsement. Where this site links to an external resource it is neither
controlled nor monitored by this site, its contents may change without notice,
and its accuracy, safety and availability are the responsibility of whoever
operates it. Following an external link is at your own risk.

### Non-custodial and read-only

**This site holds no funds, custodies no assets, and operates no wallet.**
There are no accounts, no sign-in, no balances, and no transaction-signing
capability of any kind. Nothing on this site can move money, and no action
taken on it can spend, receive or authorise a transfer. It cannot recover a
lost key, reverse a transaction, or help with funds sent anywhere.

### Live data may be wrong

Figures on this site come from third-party sources — a Monero node, a market
data provider, a public node census — and are shown as received. They may be
**delayed, incomplete, degraded, cached, or simply wrong**, and the site may
be unreachable at any time. Where data is stale the page says so, but a
correct-looking number is not a guarantee of a correct number. **Do not rely on
anything here for a financial, operational or security decision.** Verify
against your own node or another independent source.

### The simulators are simulated

Some surfaces render **invented values by design**, in order to illustrate a
mechanism, and every one of them says so on its own face — the interactive
protocol demonstrations at `/learn/sim` and the beta-chain explorer at
`/operate/superstress/explorer` are the two a reader is most likely to meet.
They are not chain data, not historical data, and not a prediction of anything.

**The rule is the property, not the list.** A surface that invents a figure
labels it; a surface that reports one names where it came from, through the
provenance vocabulary this site's displayed figures carry. No single gate holds
that, and the pieces are worth naming apart. `app/verify-prng.mjs` holds *where
invention may live* — zero `Math.random()` call sites under `app/src/` outside
`src/protocols/`, with a paired control so the check cannot pass by scanning
nothing. `app/verify-provenance.mjs` holds the freshness half: that the
vocabulary is total, and that a badge cannot claim a freshness it has no way to
know. The *labelling* is held per surface — on the explorer,
`app/verify-explorer.mjs` asserts every provenance badge reads `MODEL` and that
the other four sources are absent, in both directions. That *every* displayed
figure carries a badge at all is a convention this project holds itself to, not
a build failure. This paragraph deliberately does not enumerate, and for a
second reason: the previous version of this sentence scoped the rule to `/learn` and missed the explorer entirely, and a
count would go stale the same way the next time a surface is added.

The explorer is the one that most needs saying, because it wears an explorer's
clothes — block tiles, confirmation depths, a fee ladder, a transaction feed —
and an explorer is normally a window onto a real chain. This one is a window
onto a model. Its header reads `MODEL · WIND TUNNEL · NOTHING HERE WAS
MEASURED`, its transaction ids are `sim:` followed by sixteen hex characters
rather than a real sixty-four, and its chain is *seeded* rather than random, so
the same block always shows the same contents.

(A rule about what a page CLAIMS should not be scoped by the prefix its URL
happens to have, nor by a count of the pages that happened to exist when it was
written.)

### Your jurisdiction is your responsibility

**The legal treatment of cryptocurrency — and of privacy-preserving
cryptocurrency in particular — varies enormously between jurisdictions and
changes frequently.** Something lawful where this site is read may be
restricted, licensable or prohibited where you are. Any description on this
site of a law, regulation or regulatory position is a summary written at a
point in time, is not comprehensive, and may be out of date. **You are solely
responsible for determining and complying with the laws that apply to you.**

### Warranty and liability

Quoting the [`LICENSE`](LICENSE) this project ships under, because it governs
the content as well as the code:

> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
> FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
> IN THE SOFTWARE.

To the fullest extent permitted by law, the operator and contributors accept
no liability for any loss or damage arising from use of, or reliance on, this
site or anything linked from it.

---

## License

MIT — see [`LICENSE`](LICENSE).

```
Copyright (c) 2026 Satoshi's Vision Archive
```

---

*"Privacy is not a crime. It is a right."*
— The Monero Community
