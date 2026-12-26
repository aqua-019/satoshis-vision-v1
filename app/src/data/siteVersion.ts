/**
 * data/siteVersion.ts — the build's own version identity, and nothing else.
 *
 * ── WHY THIS IS ITS OWN LEAF (p3·17) ────────────────────────────────────
 * `SITE_VERSION` lived in `data/releases.ts` beside `CURATED`, and `NavTop`
 * imports it — so the entry chunk carried all five curated release notes on
 * every route. Measured at `bda0491`: each of the five prose strings grepped
 * to exactly 1 in the served entry (`dist/assets/index-*.js`), ~600 B of
 * editorial copy that only `/about/sources` ever renders, paid for by all
 * fourteen routes at first paint.
 *
 * This is the FOURTH application of the same lesson — `design/canvasColor.ts`,
 * `pages/future/repoPulse.tsx`, `pages/future/data.ts`, and now here. Rollup
 * chunks per MODULE, not per export, so the fix is always to move the symbol
 * to a module whose importers have the reachability you want.
 *
 * KEEP THIS LEAF TINY. The foot, which shows it, is eager, so anything added to this file is
 * paid for by every route on first paint. Release-note PROSE goes in
 * `releases.ts`, which is lazy (its only importer is `SourcesPage`).
 *
 * ── WHY THE LABEL IS A BUILD-TIME CONSTANT, NOT FEED-DERIVED ────────────
 * Carried forward verbatim in intent from the docblock this constant used to
 * live under: the chrome's version badge is BUILD identity. Deriving it from
 * a live GitHub feed would let a stale deployment advertise a version whose
 * code is not actually in the bundle the visitor is running. The release
 * LIST may be live; the LABEL may not.
 *
 * ── WHY `r` (`SITE_REL`): A RELEASE COUNTER THE REPO OWNS ───────────────
 * After `v6.1.9`, tags stopped and twenty-two PRs (#164–#185) shipped with
 * a frozen `v6.0.5` label. The repo first fixed that by keying the build
 * label to GitHub's pull request number (`SITE_PR`, rendered `v6 · #NNN`),
 * checked against PR URLs in `handoffs/LOG.md`. That cured staleness, but
 * left the site's version identity tied to an external counter — every
 * chore or track merge on GitHub advanced the public version number, and
 * `main` vs `v7` track PRs shared one GitHub PR sequence.
 *
 * `SITE_REL` replaces that with a release counter the repo itself owns,
 * rendered as `r<k>` (e.g. `v6 · r0`, `v7 · r1`). The authority is the
 * committed release lines in `handoffs/LOG.md` matching:
 *
 *   `- XMRIRISH-YYYYMMDD-NN · done · r<k> — ...`
 *
 * Only deliberate releases into `main` carry `· done · r<k> —` and advance
 * the counter; intermediate track handoffs on `v7` fold into the release
 * without burning numbers. Because `handoffs/LOG.md` is a committed file,
 * CI can verify it under shallow `actions/checkout@v4` (fetch-depth 1)
 * without needing git history or any network call.
 *
 * ── ZERO STATE ON `v7`, AND THE V7 RELEASE INTO `main` ──────────────────
 * While `v7` is under active development, `SITE_REL` sits at `0` (`r0`)
 * and `SITE_ERA` stays `"v6"` (`v6 · r0` on `v7` previews; production is
 * untouched because `v7` is not deployed to production). No line in
 * `handoffs/LOG.md` carries a `· done · r<k> —` token yet.
 *
 * When the V7 release lands into `main`, that release:
 *   1. Writes the first release line (`r1`) in `handoffs/LOG.md`.
 *   2. Bumps `SITE_REL` from `0` to `1` (and flips `SITE_ERA` if chosen).
 *   3. Retires `SITE_PR` from this file.
 *
 * ── WHY LINES 95–100 STAY UNTOUCHED ON `v7` ─────────────────────────────
 * Until the V7 release retires `SITE_PR`, `main` still bumps `SITE_PR` on
 * line 99 in every `main` handoff. Leaving lines 95–100 (the blank
 * separator, the `SITE_PR` docblock, `export const SITE_PR`, and the
 * trailing blank line) byte-for-byte untouched on `v7` keeps every merge
 * of `main` into `v7` conflict-free.
 *
 * ── THE STALENESS GATE (`verify-releases.mjs` §8) ───────────────────────
 * An equality check between two hand-maintained constants detects
 * disagreement, not staleness — both sides can sit still together. The
 * authority has to move whenever a release ships: `handoffs/LOG.md`.
 *
 * `verify-releases.mjs` audits `handoffs/LOG.md` against `SITE_REL` with
 * five rules:
 *   1. At least 60 handoff lines (`- XMRIRISH-YYYYMMDD-NN · `) exist, so
 *      a truncated or reshaped log cannot pass silently.
 *   2. Zero state (`SITE_REL === 0`): zero release lines exist in the log
 *      and the post-zero rules do not run. Once any `r<k>` line lands,
 *      `SITE_REL === 0` fails immediately ("label sits still").
 *   3. Armed (`SITE_REL > 0`): release lines must number `1, 2, 3 …` up
 *      to `SITE_REL` strictly in file order — catching gaps, duplicates,
 *      out-of-order numbers, starting above 1, or a label moved ahead of
 *      the log.
 *   4. Armed (`SITE_REL > 0`): the last handoff line in `handoffs/LOG.md`
 *      must itself be a release line (folded track lines come before it).
 *   5. Armed (`SITE_REL > 0`): `SITE_REL` must equal that last release
 *      number — catching a shipped release whose label sat still.
 *
 * The gate reads `SITE_REL` directly rather than parsing `SITE_VERSION`, so
 * display formatting and gate logic never drift apart.
 */

/** The product era. The app has been the v6 SPA since v6.1.0 deleted the v4
 *  static site; v6.1.9 was the last release that carried a patch number. */
export const SITE_ERA = "v6";

/** The pull request this build ships. Bump it in the SAME commit that opens
 *  the PR — `verify-releases.mjs` fails the build once `handoffs/LOG.md`
 *  records a newer one, which is the staleness detector described above. */
export const SITE_PR = 285;

/** The repo-owned release number (`r<k>`). Stays `0` on `v7` until the V7
 *  release into `main` writes the `r1` release line in `handoffs/LOG.md`,
 *  bumps this constant to `1`, and retires `SITE_PR`. */
export const SITE_REL = 0;

/** The rendered version label (`Footer.tsx`, linking to
 *  `/about/sources#release-notes`, and `ColdBootConsole.tsx`).
 *
 *  DERIVED, never typed twice: the label and the number cannot disagree,
 *  because there is only one number. The gate reads `SITE_REL` directly rather
 *  than regexing this string — a parser over a display label is a defect class
 *  this repo has paid for more than once, and it is avoidable here for free. */
export const SITE_VERSION = `${SITE_ERA} · r${SITE_REL}`;
