// mempool/mem-stats.tsx — the ONE derivation of mempool telemetry (tx count,
// pool weight, oldest tx, median fee/B, fee-tier bands, next-block ETA), shared
// by every mempool surface (Reactor, Classic, Bridge, Sediment, Constellation,
// Terminal).
//
// Before this module, medianPerB existed four times (terminal.tsx, constellation.tsx,
// classic.tsx twice — once across the whole pool, once per fee tier inside a render
// loop), and the next-block ETA existed once, hardcoded to Classic's own 120s literal
// (CLASSIC_BLOCK_TARGET) instead of reading the node's real data.blockTarget. This
// repo has had an ALL-REAL-DATA invariant since v5.0.14 — a hardcoded number styled
// as a live reading is a bug, not a placeholder — so every figure here is derived
// from `data`, and the not-ready case renders "—", never a fabricated 0.
//
// The figures describe the WHOLE pool. While the server's list is cut at 100 rows
// (`data.pool`), count, weight, median, oldest and bands are the server's own
// whole-pool figures; otherwise the rows are the pool and everything is derived
// from them. The two never mix.
//
// `useMemStats` is a pure derivation memoised on `data.mempool` / `data.pool` (+ the
// handful of other fields it reads) — it must NEVER call `useTick`, or every consumer of
// `MemStatStrip` would re-render once a second. The one figure that legitimately
// ticks (the next-block countdown) is isolated in `BlockEta`, a leaf component that
// owns its own `useTick(1000)` so only its text re-renders each second — mirroring
// `classic.tsx`'s `ClassicEta` (classic.tsx:37-48), which this generalises.

import * as React from "react";
import type { MoneroLive, Tx } from "@/data/types";
import { fmtBytes, fmtN, poolBytes } from "@/data/types";
import { FEE_TIER_LABELS, feeTierIndex } from "@/data/map";
import { freshAt, hasData } from "@/data/feed-status";
import { Stat } from "@/design/primitives";
import { SkeletonBox } from "@/design/Skeleton";
import { useTick } from "@/design/ArtBackground";

export interface FeeBand {
  label: string;
  count: number;
  pct: number;
}

export interface MemStats {
  txCount: number;
  poolBytes: number;
  /** The oldest KNOWN age in the pool, or null when no tx in it carries one.
   *  Never 0 over an empty set, and never `Math.max()` of nothing (which is
   *  -Infinity and was one `|| 0` away from claiming "just arrived"). p4·M9a. */
  oldestAgeSec: number | null;
  /** Which clock `oldestAgeSec` counts from — the source of the tx it came
   *  from. "site" means the figure is how long THIS SITE has seen the tx, a
   *  lower bound on its real age, and the strip labels it "seen" not "age". */
  ageBasis: "node" | "site" | null;
  /** LISTED txs whose arrival no clock reported. */
  unagedCount: number;
  medianPerB: number;
  feeBands: FeeBand[];
  /** Seconds until the next block is DUE on the node's live block-target.
   *  MAY BE NEGATIVE — see nextBlockEtaSec(). */
  nextBlockEtaSec: number;
  /** the tip is already older than blockTarget */
  overdue: boolean;
}

export const fmtMMSS = (sec: number): string => {
  const s = Math.max(0, Math.round(sec));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

/** Median of `tx.perB` — null-safe, even/odd handled. The one implementation. */
function medianOfPerB(txs: Tx[]): number {
  if (!txs.length) return 0;
  const sorted = txs.map((t) => t.perB).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Seconds since the tip's block, interpolated from the last snapshot to now —
 *  the same shape as classic.tsx's ClassicEta, generalised to read the node's
 *  real `data.blockTarget` instead of a hardcoded 120. Not memoised: callers
 *  that need a live countdown (BlockEta) call this fresh on every tick.
 *
 *  DELIBERATELY NOT FLOORED AT 0. Monero block arrival is a Poisson process, so
 *  running past the target is the ordinary case, not an anomaly — roughly a
 *  third of blocks do. A countdown clamped at zero parks on "0:00" and keeps
 *  asserting a block is due *now* for as long as the wait lasts, which is a
 *  fabricated reading of exactly the kind the ALL-REAL-DATA invariant exists to
 *  prevent. Callers render a negative value as "+0:37 overdue". */
function nextBlockEtaSec(data: MoneroLive): number {
  // Elapsed since the BLOCKS endpoint last answered — that is where
  // blocks[0].age comes from, so measuring from the feed-wide heartbeat
  // would keep the countdown moving on a snapshot that never arrived.
  const sinceTip = (data.blocks[0]?.age ?? 0) + Math.floor((Date.now() - freshAt(data.status.blocks)) / 1000);
  const target = data.blockTarget || 120;
  return target - sinceTip;
}

/** Pure derivation of mempool telemetry from `data`. Memoised on the fields it
 *  reads — does NOT call useTick, so consumers only re-render when the
 *  underlying snapshot actually changes. */
export function useMemStats(data: MoneroLive): MemStats {
  return React.useMemo<MemStats>(() => {
    const { mempool: txs, pool } = data;
    // While nobody can tell how many there are, this counts the listed ones, and the strip calls them a part.
    const txCount = pool?.tx_count ?? txs.length;

    const feeBands: FeeBand[] = FEE_TIER_LABELS.map((label, i) => ({ label, count: pool?.fee_histogram?.[i]?.tx_count ?? 0, pct: 0 }));
    if (txCount) {
      if (!pool) for (const t of txs) {
        const idx = feeTierIndex(t.perB, data.feeTiers);
        if (idx >= 0) feeBands[idx].count++;
      }
      for (const band of feeBands) band.pct = band.count / txCount;
    }

    // One pass: the oldest KNOWN age, the clock it came from, and how many
    // txs have no age at all. A tx with `age: null` is skipped, never scored
    // as 0 — 0 would be the newest tx in the pool, which is the opposite of
    // what "unknown" means.
    let oldestAgeSec: number | null = null;
    let ageBasis: MemStats["ageBasis"] = null;
    let unagedCount = 0;
    for (const t of txs) {
      if (t.age == null) { unagedCount++; continue; }
      if (oldestAgeSec == null || t.age > oldestAgeSec) { oldestAgeSec = t.age; ageBasis = t.ageSource; }
    }
    // The oldest LISTED tx is not the oldest in a pool the list only samples.
    if (pool) {
      const age = pool.oldest_tx_age_seconds;
      oldestAgeSec = age == null ? null : Math.max(0, age);
      ageBasis = age == null ? null : "node";
    }

    return {
      txCount,
      // null when no node gave a total for a pool read in part: every reader here formats it with fmtBytes, a dash
      poolBytes: poolBytes(data)!,
      oldestAgeSec,
      ageBasis,
      unagedCount,
      medianPerB: pool ? pool.median_fee_rate ?? 0 : medianOfPerB(txs),
      feeBands,
      nextBlockEtaSec: nextBlockEtaSec(data),
      overdue: nextBlockEtaSec(data) < 0,
    };
  }, [data.mempool, data.pool, data.feeTiers, data.blocks, data.status, data.blockTarget]);
}

/** The ticking next-block countdown. Isolated so only this text re-renders
 *  each second — the ribbon/strip around it stays untouched. `offsetSec`
 *  shifts a further-out queued slot one block-target past the imminent one
 *  (mirrors classic.tsx's QUEUED vs NEXT cards). */
export function BlockEta({ data, offsetSec = 0, prefix = "" }: { data: MoneroLive; offsetSec?: number; prefix?: string }): JSX.Element {
  // `{ motion: false }` because this is a real MM:SS countdown, not decoration.
  // v6.0.8 made `useTick` tier-aware and reduced-motion-aware by default: a
  // plain `useTick(1000)` here would FREEZE under prefers-reduced-motion, and a
  // countdown frozen at "1:47" is a clock that lies. The opt-out keeps the
  // cadence exact on every tier; it is still paused while the tab is hidden and
  // still fires one tick immediately on return, so nothing is wasted either.
  useTick(1000, { motion: false });
  if (!hasData(data.status.network) || !hasData(data.status.blocks)) return <>—</>;
  const eta = nextBlockEtaSec(data) + offsetSec;
  // Overdue is normal for Poisson arrivals, so say so rather than parking on
  // "0:00" — the reading stays true for as long as the wait lasts. Omit any
  // "In ~" / "ETA ~" prefix when overdue so it never renders "ETA ~+0:37 overdue".
  if (eta < 0) return <span className="warn" style={{ color: "var(--y-50)" }}>+{fmtMMSS(-eta)} overdue</span>;
  return <>{prefix}{fmtMMSS(eta)}</>;
}

/** Dense five-figure strip: mempool count, pool weight, oldest tx age, median
 *  fee/B, next-block ETA. `compact` collapses it to a single inline row for
 *  views with little chrome budget (Reactor, Terminal). Renders "—" — never a
 *  fabricated 0 — until the mempool endpoint has given a list. */
export function MemStatStrip({ data, compact }: { data: MoneroLive; compact?: boolean }): JSX.Element {
  const stats = useMemStats(data);
  // txCount/poolBytes are honest zeros for an empty pool (there really are 0
  // txs, and that is a reading); medianPerB/oldestAgeSec have no defined value
  // over an empty set, so they alone gate on emptiness too. All four wait for
  // the MEMPOOL endpoint: the network one says nothing about the pool.
  const poolReady = hasData(data.status.mempool);
  // A pool the server could read only in part has a count and no median (null).
  const medianKnown = poolReady && stats.txCount > 0 && data.pool?.median_fee_rate !== null;
  const dash = "—";
  const part = data.pool?.tx_count === null;

  /* D0851 · the fourth skeleton surface, and the narrowest of the four.
     The <Stat> boxes are ALREADY box-exact: `.stat .val` is `font: 18px/1.1`,
     so the line box is fixed whatever the content, and an inline-block
     placeholder of 0.8em is zero-CLS by construction. Nothing needs reserving.

     What was missing is the DISTINCTION. A dash meant three different things:
     still arriving, answered-and-empty, and endpoint dead. Only the first is a
     skeleton. Shimmering a dead endpoint would claim "arriving" about something
     that is not coming — the fabrication rule applied to motion rather than to
     a number. So: phase "loading" (never answered, not yet failed) shimmers;
     everything else keeps the honest em-dash. */
  const pending = (w: number, key: "mempool" | "network" = "mempool") =>
    data.status[key].phase === "loading" ? <SkeletonBox w={w} h="0.8em" style={{ display: "inline-block", verticalAlign: "-0.05em" }} /> : dash;

  if (compact) {
    return (
      <div
        className="mono dim"
        style={{ display: "flex", alignItems: "center", gap: "var(--sp-3)", fontSize: "var(--fs-label)", flexWrap: "wrap" }}
      >
        <span>
          <span className="acc" data-memstat="mempool" data-memstat-value={poolReady ? stats.txCount : ""}>{poolReady ? fmtN(stats.txCount) : dash}</span> {part && "of the "}mempool
        </span>
        <span data-memstat="bytes" data-memstat-value={poolReady ? stats.poolBytes ?? "" : ""}>{poolReady ? fmtBytes(stats.poolBytes) : dash}</span>
        <span data-memstat="oldest" data-memstat-value={poolReady && stats.oldestAgeSec != null ? stats.oldestAgeSec : ""} data-memstat-basis={poolReady ? stats.ageBasis ?? "" : ""}>
          {poolReady && stats.oldestAgeSec != null ? `${stats.oldestAgeSec}s ${stats.ageBasis === "site" ? "oldest seen" : "oldest"}` : dash}
        </span>
        <span data-memstat="median" data-memstat-value={medianKnown ? Math.round(stats.medianPerB) : ""}>{medianKnown ? `${Math.round(stats.medianPerB).toLocaleString()} pcn/B med` : dash}</span>
        <span style={{ color: "var(--p-50)" }} data-memstat="eta" data-memstat-value={hasData(data.status.network) ? stats.nextBlockEtaSec : ""}>
          {hasData(data.status.network) ? <BlockEta data={data} /> : dash} next block
        </span>
      </div>
    );
  }

  return (
    <section className="mem-stat-strip" style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "var(--sp-2)" }}>
      {/* `display: contents` keeps the inner .stat as the grid item, so these
          hooks add no layout box.
          data-memstat names the figure; data-memstat-value carries the RAW
          number. verify-memstats.mjs compares the raw values, not the rendered
          text, because each view is free to format in its own idiom — Terminal
          zero-pads its tx count to "038" where the strip renders "38". Those
          are the same reading, and the gate has to be able to say so. */}
      <div data-memstat="mempool" data-memstat-value={poolReady ? stats.txCount : ""} style={{ display: "contents" }}>
        <Stat k="MEMPOOL" v={poolReady ? fmtN(stats.txCount) : pending(38)} sub={part ? "a part" : "txs"} tone="acc" />
      </div>
      <div data-memstat="bytes" data-memstat-value={poolReady ? stats.poolBytes ?? "" : ""} style={{ display: "contents" }}>
        <Stat k="WEIGHT" v={poolReady ? fmtBytes(stats.poolBytes) : pending(56)} sub="pool" />
      </div>
      {/* p4·M9a — `data-memstat-value` is EMPTY when no tx in the pool carries
          an age, and the tile shows the em-dash: a pool whose node reports
          `receive_time: 0` on every row has no oldest, and the old
          `Math.max(...ages)` over `now - 0` printed the Unix epoch here as a
          duration. `data-memstat-basis` says which clock the figure counts
          from; when it is the site's own first sighting the label reads
          "seen", because that number is how long WE have seen the tx, not how
          long the network has. */}
      <div data-memstat="oldest" data-memstat-value={poolReady && stats.oldestAgeSec != null ? stats.oldestAgeSec : ""} data-memstat-basis={poolReady ? stats.ageBasis ?? "" : ""} style={{ display: "contents" }}>
        <Stat k="OLDEST" v={poolReady ? (stats.oldestAgeSec != null ? `${stats.oldestAgeSec}s` : dash) : pending(44)} sub={stats.ageBasis === "site" ? "seen" : "age"} />
      </div>
      <div data-memstat="median" data-memstat-value={medianKnown ? Math.round(stats.medianPerB) : ""} style={{ display: "contents" }}>
        <Stat k="MEDIAN" v={medianKnown ? Math.round(stats.medianPerB).toLocaleString() : pending(52)} sub="pcn/B" />
      </div>
      <div data-memstat="eta" data-memstat-value={hasData(data.status.network) ? stats.nextBlockEtaSec : ""} style={{ display: "contents" }}>
        <Stat k="NEXT BLOCK" v={hasData(data.status.network) ? <BlockEta data={data} /> : pending(48, "network")} sub="eta" tone="p" />
      </div>
    </section>
  );
}
