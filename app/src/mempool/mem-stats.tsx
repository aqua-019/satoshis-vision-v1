// mempool/mem-stats.tsx — the countdown to the next block, as the cold boot's
// console shows it.
//
// Counted from the newest block's age against the block target that the node
// reports, and "—" until both are there: this repo has had an ALL-REAL-DATA
// invariant since v5.0.14, so a number that nobody has read is not shown.

import type { MoneroLive } from "@/data/types";
import { freshAt, hasData } from "@/data/feed-status";
import { useTick } from "@/design/ArtBackground";

const fmtMMSS = (sec: number): string => {
  const s = Math.max(0, Math.round(sec));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

/** Seconds until the next block is due: the node's own `data.blockTarget`, less
 *  the age of the tip's block, carried on from the last snapshot to now. Not
 *  memoised: BlockEta calls it fresh on every tick.
 *
 *  DELIBERATELY NOT FLOORED AT 0. Monero block arrival is a Poisson process, so
 *  running past the target is the ordinary case, not an anomaly — roughly a
 *  third of blocks do. A countdown clamped at zero parks on "0:00" and keeps
 *  asserting a block is due *now* for as long as the wait lasts, which is a
 *  fabricated reading of exactly the kind the ALL-REAL-DATA invariant exists to
 *  prevent. A negative value is rendered as "+0:37 overdue". */
function nextBlockEtaSec(data: MoneroLive): number {
  // Elapsed since the BLOCKS endpoint last answered — that is where
  // blocks[0].age comes from, so measuring from the feed-wide heartbeat
  // would keep the countdown moving on a snapshot that never arrived.
  const sinceTip = (data.blocks[0]?.age ?? 0) + Math.floor((Date.now() - freshAt(data.status.blocks)) / 1000);
  const target = data.blockTarget || 120;
  return target - sinceTip;
}

/** The ticking next-block countdown. Isolated so only this text re-renders
 *  each second and not the console around it. */
export function BlockEta({ data }: { data: MoneroLive }): JSX.Element {
  // `{ motion: false }` because this is a real MM:SS countdown, not decoration.
  // v6.0.8 made `useTick` tier-aware and reduced-motion-aware by default: a
  // plain `useTick(1000)` here would FREEZE under prefers-reduced-motion, and a
  // countdown frozen at "1:47" is a clock that lies. The opt-out keeps the
  // cadence exact on every tier; it is still paused while the tab is hidden and
  // still fires one tick immediately on return, so nothing is wasted either.
  useTick(1000, { motion: false });
  if (!hasData(data.status.network) || !hasData(data.status.blocks)) return <>—</>;
  const eta = nextBlockEtaSec(data);
  // Overdue is normal for Poisson arrivals, so say so rather than parking on
  // "0:00" — the reading stays true for as long as the wait lasts.
  if (eta < 0) return <span className="warn" style={{ color: "var(--y-50)" }}>+{fmtMMSS(-eta)} overdue</span>;
  return <>{fmtMMSS(eta)}</>;
}
