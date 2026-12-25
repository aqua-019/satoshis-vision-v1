/**
 * pages/future/repoPulse.tsx — the live GitHub-repo-pulse readout, as its
 * own leaf. Exports `FeedEmpty` and `RepoPulseReadout` and nothing else.
 *
 * It is a file of its own because Rollup chunks per MODULE, not per export:
 * what is homed beside it is paid for by every page that shows a pulse
 * (/operate/peers, /operate/superstress, /future/protocol). So this file
 * imports ONLY what the readout itself needs — see `design/canvasColor.ts`
 * for the same rule.
 */

import { useRepoPulse, agoStr, isStale, repoPulseEndpoint, type FeedState } from "@/data/useCachedFeed";

/* ── empty states — visible, specific, never fabricated ─────────── */

export function FeedEmpty({ state, endpoint, what }: { state: FeedState; endpoint: string; what: string }) {
  if (state === "load" || state === "cached") {
    return <div className="mono dim2" style={{ fontSize: "var(--fs-mono)" }}>fetching…</div>;
  }
  return (
    /* overflowWrap:"anywhere" is load-bearing, not tidiness. `endpoint` is a
       query-string URL with no spaces, so it is ONE unbreakable token: in the
       ~290px partner card on /operate/peers it ran straight out of this dashed
       box and was clipped at the card edge. Found by looking at the degraded
       render — no
       gate sees it, because the box does not overflow the PAGE (the card clips
       it), so a scrollWidth check reads zero while the text is unreadable. */
    <div className="mono" style={{ fontSize: "var(--fs-body)", lineHeight: 1.7, color: "var(--y-50)", border: "1px dashed var(--ink-20)", padding: "10px 12px", overflowWrap: "anywhere" }}>
      <code>{endpoint}</code> returned no data — {what} is fetched server-side and failed
      upstream. Nothing cached yet; this retries on your next visit.
    </div>
  );
}

/**
 * The live star/issue/push/issue-age readout — on TrustedPeersPage (any
 * partner card whose EcoEntry carries a `repo`, today only Superbrain) and on
 * the Superstress hub. A second readout of the same repo costs no extra
 * request, because `useCachedFeed`'s `fetchOnce` dedupes in-flight/cached
 * requests by cache id at module scope (data/useCachedFeed.ts), not by call
 * site.
 */
export function RepoPulseReadout({ repo }: { repo: string }) {
  const { pulse, state } = useRepoPulse(repo);
  // Two INDEPENDENT staleness reads. Before v6.1.1 one badge derived from
  // pushed_at spoke for the whole repo, so monero-project/research-lab —
  // which nobody pushes to, but whose issues carry the actual MRL
  // discussion — rendered as "repo quiet · 485d ago". That told visitors
  // Monero research had stopped, which is false. Push age and issue age are
  // different facts and now read as different lines.
  const pushStale = pulse ? isStale(pulse.pushed) : false;
  const issueStale = pulse ? isStale(pulse.issueAt) : false;

  return pulse ? (
    // flexWrap so four readouts still fit at 390px, where .col-2 is 1-up.
    <div className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--ink-80)", display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
      <span>★ {pulse.stars.toLocaleString()}</span>
      {/* GitHub's open_issues_count counts open PRs as issues. Saying
          "issues N" without that caveat overstates the number. */}
      <span>open issues {pulse.issues} <span className="dim2">(incl. PRs)</span></span>
      {/* data-readout makes each signal individually addressable by the
          DOM gate, instead of a whitespace-fragile innerText regex. */}
      <span data-readout="push" style={{ color: pushStale ? "var(--y-50)" : "var(--g-50)" }}>
        last push · {agoStr(pulse.pushed)}{pushStale ? " · quiet" : ""}
      </span>
      {/* A repo with no issue activity reports "—" in dim, never green:
          absence of data is not a healthy reading. */}
      <span data-readout="issue" style={{ color: pulse.issueAt ? (issueStale ? "var(--y-50)" : "var(--g-50)") : "var(--ink-40)" }}>
        last issue activity · {agoStr(pulse.issueAt)}{pulse.issueAt && issueStale ? " · quiet" : ""}
      </span>
    </div>
  ) : (
    <FeedEmpty state={state} endpoint={repoPulseEndpoint(repo)} what="this repo's GitHub pulse" />
  );
}
