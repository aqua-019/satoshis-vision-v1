// AUTO-PORTED from mempool/classic.jsx
// Run `npm run port` to refresh. Manual fixups land in MIGRATION.md.
import * as React from "react";
import { fmtAgeS, fmtBytes, poolBytes, shortHash as ShortHash } from "@/data/types";
import { FEE_TIER_LABELS, feeTierIndex } from "@/data/map";
import { hasData, type FeedStatusMap } from "@/data/feed-status";
import type { Block, MoneroLive, PoolTotals, Tx } from "@/data/types";
import { useMempoolTracking, MemViewShell, TrackChip, MemTxTable, NO_LIST, NO_LIST_LABEL, noPoolList, type Tracking } from "@/mempool/mempool-shared";
import { chainTip, CONF_UNLOCK, RIBBON_BLOCKS } from "@/mempool/conf";
import { BlockEta } from "@/mempool/mem-stats";
import { NodeProvenance } from "@/design/primitives";
import { useRibbonGlide } from "@/mempool/useRibbonGlide";
import { useLadderAnchor } from "@/mempool/useLadderAnchor";
import { useReducedMotion } from "@/design/useReducedMotion";

interface ViewProps {
  data: MoneroLive;
  bg?: { intensity?: "calm" | "busy" | "chaotic"; scan?: boolean };
  focusBlock?: number | null;
  onClearFocus?: () => void;
}

// classic.jsx — CLASSIC · cleaner / sleeker take on the v4 mempool-explorer.
//
// Same data + behavior as Reactor (search, track-tx, 10-conf ribbon, tx detail,
// confirmation panel), but with the HUD chrome stripped: no scanlines, lighter
// glow, simpler borders, generous whitespace. The "default-pretty" option for
// users who want signal-over-style.
//
// NOTE on "overdue": an earlier version of this comment claimed Classic surfaces
// an "+M:SS overdue" state once more than ~120s has elapsed since the last
// confirmation. That was never actually true — the old ClassicEta clamped at
// Math.max(0, …), same as the shared BlockEta (mem-stats.tsx) this view now
// uses. Overdue detection is still unimplemented; BlockEta would need to grow
// it (out of scope here — mem-stats.tsx isn't owned by this file).

// A tracked tx pins its block height ONCE at search time (see mempool/conf.ts);
// the ribbon highlight and the detail panel both derive confirmations live from
// that pinned height + the current tip, so they can never disagree.

/* ── flatter block ribbon ─────────────────────────────────── */

type RibbonCardStatus = "queued" | "next" | "current" | "past" | "placeholder";

interface QueuedRibbonSlot {
  height: number | null;
  /** null = not known: no list was read yet */
  txs: number | null;
  sizeKB?: number;
  reward?: number;
  age?: number;
  conf?: number;
}

type RibbonSlotData = Block | QueuedRibbonSlot;

export interface ClassicBlockProps {
  block: RibbonSlotData;
  status: RibbonCardStatus;
  confLabel: string;
  tracked: boolean;
  tracking: Tracking;
  data: MoneroLive;
  onClick?: () => void;
  glideKey?: number;
  etaNode?: React.ReactNode;
}

const BLK_CARD_BASE: React.CSSProperties = {
  minHeight: 132, padding: "var(--sp-3) var(--sp-2)", borderRadius: 6,
  display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: "var(--f-mono)",
};

export function ClassicBlock({ block, status, confLabel, tracked, tracking, data, onClick, glideKey, etaNode }: ClassicBlockProps) {
  const isQueued = status === "queued" || status === "next";
  const isPlaceholder = status === "placeholder";
  const isPending = isQueued || isPlaceholder;
  const h = block.height;
  const interactive = !isPending && h != null && typeof onClick === "function";
  return (
    <div
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive && h != null ? `Block ${h.toLocaleString()}, ${confLabel}` : undefined}
      data-glide-key={glideKey}
      data-tracked-block={tracked && h != null ? h : undefined}
      data-tracked-tx={tracked && tracking?.kind === "tx" ? tracking.id : undefined}
      className={"mp-block" + (glideKey != null ? " glide-block" : "")}
      style={{ display: "flex", flexDirection: "column", gap: "var(--sp-1)", cursor: interactive ? "pointer" : "default", minWidth: 108 }}
    >
      <div style={{ padding: "0 2px" }}>
        <div className="mono" style={{ fontSize: "var(--fs-mono)", color: isPending ? "var(--ink-40)" : "var(--ink-100)" }}>
          {h == null ? "—" : (isQueued ? "~" : "#") + h.toLocaleString()}
        </div>
        <div className="mono" style={{ fontSize: "var(--fs-label)", letterSpacing: "0.08em", color: isPending ? "var(--ink-40)" : "var(--tk-accent)", textTransform: "uppercase", marginTop: 1 }}>
          {confLabel}
        </div>
      </div>
      <div style={{
        ...BLK_CARD_BASE,
        border: tracked ? "1.5px solid var(--y-50)" : isPending ? "1px dashed var(--ink-20)" : "1px solid color-mix(in srgb, var(--accent-structural) 45%, transparent)",
        background: isPending
          ? "color-mix(in srgb, var(--surface-sunk) 30%, transparent)"
          : "linear-gradient(180deg, color-mix(in srgb, var(--accent-structural) 42%, transparent), color-mix(in srgb, var(--accent-structural) 78%, transparent))",
        color: isPending ? "var(--ink-60)" : "var(--bg-0)",
        boxShadow: tracked ? "0 0 12px color-mix(in srgb, var(--status-warn) 40%, transparent)" : "none",
      }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 500, lineHeight: 1, color: isPending ? "var(--ink-80)" : "var(--bg-0)" }}>
            {isPlaceholder || status === "queued" ? "—" : block.txs ?? "—"}
          </div>
          <div style={{ fontSize: "var(--fs-label)", opacity: isPending ? 0.6 : 0.7, marginTop: isPending ? "var(--sp-1)" : 2 }}>
            {!isPending ? "TXS" : isPlaceholder ? "AWAITING NODE" : status === "next" ? `NEXT · ${block.txs ?? "—"} TXS` : "QUEUED"}
          </div>
        </div>
        <div style={{ fontSize: "var(--fs-label)", opacity: 0.9, lineHeight: 1.5 }}>
          {isPending ? (
            <><div>—</div><div>{isQueued ? (etaNode || "—") : "—"}</div></>
          ) : (
            <>
              <div>{(block.sizeKB ?? 0).toFixed(1)} KB</div>
              <div>{(block.reward ?? 0).toFixed(2)} XMR</div>
              <div style={{ opacity: 0.7 }}>{Math.floor(Math.max(0, block.age ?? 0) / 60)}m ago</div>
            </>
          )}
        </div>
      </div>
      {tracked ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 2 }}>
          <div style={{ fontSize: "var(--fs-mono)", color: "var(--y-50)", lineHeight: 1 }}>▲</div>
          <TrackChip tracking={tracking} data={data} />
        </div>
      ) : null}
    </div>
  );
}

export interface ClassicRibbonProps {
  data: MoneroLive;
  tracking: Tracking;
  onSelectBlock?: (height: number) => void;
}

const RIBBON_DIV: React.CSSProperties = {
  alignSelf: "stretch", flex: "0 0 auto", display: "flex",
  flexDirection: "column", alignItems: "center", justifyContent: "center",
  gap: "var(--sp-1)", padding: "0 var(--sp-1)",
};
const RIBBON_VTEXT: React.CSSProperties = {
  fontSize: "var(--fs-label)", letterSpacing: "0.14em",
  writingMode: "vertical-rl", transform: "rotate(180deg)",
};

/** What the next block is projected to hold. While the list is cut that is the
 *  server's fee-sorted fill over the WHOLE pool — the listed 100 are neither the
 *  pool nor its dearest part. Otherwise it is every listed tx, as it always was.
 *  null until a list was read. */
const projectedOf = (d: MoneroLive): PoolTotals["projected_block"] =>
  d.pool ? d.pool.projected_block
    : hasData(d.status.mempool) ? { tx_count: d.mempool.length, bytes: poolBytes(d) ?? 0 }
    : null;

export function ClassicRibbon({ data, tracking, onSelectBlock }: ClassicRibbonProps) {
  // Derive pending heights from chainTip(data) — the newest CONFIRMED block
  // height. Using `data.height` (`get_info.height === tip + 1`) skipped `tip + 1`
  // entirely and rendered `~2` / `~1` when `tip === 0` before the first poll.
  const tip = chainTip(data);
  const realPast = data.blocks.slice(0, RIBBON_BLOCKS);
  const ribbon: { b: RibbonSlotData; status: RibbonCardStatus; confLabel: string }[] = [
    { b: { height: tip > 0 ? tip + 2 : null, txs: 0 }, status: "queued", confLabel: "QUEUED" },
    { b: { height: tip > 0 ? tip + 1 : null, txs: projectedOf(data)?.tx_count ?? null }, status: "next", confLabel: "NEXT" },
    ...realPast.map((b, i) => ({
      b,
      status: (i === 0 ? "current" : "past") as RibbonCardStatus,
      confLabel: b.conf + (b.conf === 1 ? " confirmation" : " confirmations"),
    })),
    ...Array.from({ length: Math.max(0, CONF_UNLOCK - realPast.length) }, (_, k) => {
      const slotIdx = realPast.length + k;
      return {
        b: { height: tip > slotIdx ? tip - slotIdx : null, txs: 0, conf: slotIdx + 1 },
        status: "placeholder" as RibbonCardStatus,
        confLabel: `${slotIdx + 1}/${CONF_UNLOCK} conf`,
      };
    }),
  ];

  const trackedHeight = tracking?.kind === "tx" ? (tracking.blockHeight ?? null) : null;

  // The 10th confirmation is the unlock point — find that block's slot so we can
  // drop a single vertical UNLOCK divider in the gap immediately before it.
  const dividerIndex = ribbon.findIndex((r) => r.status !== "queued" && r.status !== "next" && r.b.conf === CONF_UNLOCK);

  // The pending/mined boundary — the first slot that is neither queued nor next.
  // Derived rather than written as a literal 2 so it follows `queued` above.
  const nowIndex = ribbon.findIndex((r) => r.status !== "queued" && r.status !== "next");

  // Glide the row when the tip advances (FLIP). Keyed to chainTip(data) — the
  // newest CONFIRMED block height (data.blocks[0].height), i.e. the exact value
  // the ribbon renders from — NOT data.height (get_info chain length), which
  // ticks on a different poll and would fire the glide against an unchanged DOM
  // (no-op) or let a new block arrive with no glide (pop). The tracked ▲ arrow
  // is a child of ClassicBlock, so it travels with its block automatically.
  const glideRef = useRibbonGlide(chainTip(data));

  // p4·M8 — land the ladder on the NOW divider instead of on its far-left card.
  // The ladder is the one element on the phone composition that still scrolls
  // horizontally, and it opened at scrollLeft 0 — i.e. on `~QUEUED`, the card
  // carrying an em-dash and no reading. See useLadderAnchor for why this is a
  // one-shot and why it is instant at every motion preference.
  const ladderRef = useLadderAnchor(glideRef);

  return (
    <div className="classic-ribbon" style={{ position: "relative", padding: "var(--sp-4) 20px var(--sp-6)" }}>
      <div className="mono" style={{ display: "flex", alignItems: "center", gap: "var(--sp-2)", marginBottom: "var(--sp-2)", fontSize: "var(--fs-label)", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--ink-40)" }}>
        Confirmations <NodeProvenance source="session" keys={["blocks"]} status={data.status} /> <span className="dim2">tip − block height</span>
      </div>
      {/* `data-mem-ladder` is the ladder's only stable handle. It had none — an
          unclassed div with an inline `overflowX: auto`, reachable only as the
          parent of `[data-glide-key]` — so no gate could address the one
          element the phone composition permits to scroll. */}
      <div ref={ladderRef} data-mem-ladder style={{ display: "flex", alignItems: "flex-start", gap: "var(--sp-2)", overflowX: "auto", paddingBottom: "var(--sp-3)" }}>
        {ribbon.map((r, i) => {
          const confirmed = r.status === "current" || r.status === "past";
          const etaNode =
            r.status === "next" ? <BlockEta data={data} prefix="In ~" /> :
            r.status === "queued" ? <BlockEta data={data} offsetSec={data.blockTarget || 120} prefix="In ~" /> :
            undefined;
          return (
            <React.Fragment key={confirmed && r.b.height != null ? "b" + r.b.height : "q" + i}>
              {/* p4·M8 — the NOW divider. The Bitcoin block explorer this view
                  was forked from in v4 keeps a dashed rule at the pending/mined
                  boundary, and it is what makes a two-card phone viewport
                  legible: one block either side says "this is the present".
                  (Named by description rather than by domain: that domain is one
                  of verify-future §15's embargoed strings, and §15 walks the
                  whole tree over .tsx — see this file's sibling note in
                  verify-memphone.mjs.)
                  `nowIndex` is the first CONFIRMED slot, derived
                  from the same `status` the cards read rather than from a
                  literal 2, so a change to the queued-card count moves it.
                  It is also the anchor useLadderAnchor scrolls to. */}
              {i === nowIndex ? (
                <div data-now-divider aria-hidden style={RIBBON_DIV}>
                  <div style={{ width: 0, flex: 1, borderLeft: "1px dashed var(--ink-40)" }} />
                  <div className="mono classic-now" style={{ ...RIBBON_VTEXT, color: "var(--ink-60)" }}>NOW</div>
                </div>
              ) : null}
              {i === dividerIndex ? (
                <div aria-hidden style={RIBBON_DIV}>
                  <div style={{ width: 2, flex: 1, borderRadius: 1,
                       background: "linear-gradient(180deg, color-mix(in srgb, var(--status-warn) 12%, transparent), color-mix(in srgb, var(--status-warn) 85%, transparent), color-mix(in srgb, var(--status-warn) 12%, transparent))",
                       boxShadow: "0 0 8px color-mix(in srgb, var(--status-warn) 50%, transparent)" }} />
                  <div className="mono" style={{ ...RIBBON_VTEXT, color: "var(--y-50)" }}>UNLOCK</div>
                </div>
              ) : null}
              <ClassicBlock
                glideKey={confirmed && r.b.height != null ? r.b.height : undefined}
                block={r.b}
                status={r.status}
                confLabel={r.confLabel}
                etaNode={etaNode}
                tracked={trackedHeight != null && r.b.height === trackedHeight}
                tracking={tracking}
                data={data}
                onClick={confirmed && r.b.height != null ? () => onSelectBlock?.(r.b.height!) : undefined}
              />
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

/* ── CLASSIC VIEW · root ──────────────────────────────────── */

export function ClassicView({ data, focusBlock, onClearFocus }: ViewProps) {
  // Shared tracking — the SAME hook + detail every other view uses. The pin is
  // resolved once (onSearch) and confirmations derive live via confOf, so the
  // ribbon arrow and the detail panel always read one number.
  const { tracking, onSearch, clearTracking } = useMempoolTracking(data);
  const clear = () => {
    clearTracking();
    onClearFocus?.();
  };

  // Deep-link: open the block detail for ?block=<height>. Fires only when
  // focusBlock CHANGES (a ref guards repeats / StrictMode); resets on clear so
  // the same block can be re-opened later.
  const lastFocus = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (focusBlock == null) { lastFocus.current = null; return; }
    if (focusBlock === lastFocus.current) return;
    lastFocus.current = focusBlock;
    onSearch({ kind: "block", height: focusBlock });
    // eslint-disable-next-line
  }, [focusBlock]);

  return (
    <div className="classic-scroll" style={{ overflow: "auto", padding: 0 }}>
      <div className="classic-shell" style={{ padding: "var(--sp-3) 20px 0" }}>
        <MemViewShell id="classic" table={<MemTxTable data={data} tracking={tracking} viewId="classic" columns={["txid", "perB", "tier", "size", "age", "inout"]} onPickTx={(id) => onSearch({ kind: "tx", id })} />} data={data} tracking={tracking} onSearch={onSearch} onClearTracking={clear}>
          <ClassicRibbon data={data} tracking={tracking} onSelectBlock={(h: number) => onSearch({ kind: "block", height: h })} />
          <ClassicLanding
            data={data}
            onPickTx={(id: string) => onSearch({ kind: "tx", id, blockHeight: null })}
            trackedTxId={tracking?.kind === "tx" ? tracking.id : null}
          />
        </MemViewShell>
      </div>
    </div>
  );
}

/* ── fee tiers — the node's own four, ONE vocabulary ────────
   p4·M9a. Three vocabularies used to meet in one viewport: the server tagged
   every tx `priority` (its 1/5/20/80 pcn/B thresholds sat three orders under
   mainnet's floor), the shared table printed the node's `slow`, and these
   cards said NORMAL and ECONOMY for the SAME 20,000 pcn/B — because they
   bucketed by pool QUARTILES, a relative ranking that collapses the moment the
   pool is small or flat, and that no other surface on the site shares. The
   node's `get_fee_estimate` tiers are the only classification with NODE
   provenance and the only one that tracks the dynamic fee, so they are
   canonical: the cards read the SAME `feeTierIndex` the table, the strip's fee
   bands and the server's `fee_tier` read, in the same order, printing the same
   words. Dearest first, because that is how the cards read left to right.
   ─────────────────────────────────────────────────────────── */
// Tier colour is a 4-way qualitative legend (fastest → slowest), the same
// concept as terminal.tsx's TIER_COLORS array — not a single accent axis, so
// it draws from the existing ramp rather than accent-structural/accent-data:
// no blue role exists in the new vocabulary (slow was true blue) and forcing
// this array through the structural/data split would leave three of the four
// hues untouched while "fast" alone became theme-reactive.
interface ClassicTier {
  id: (typeof FEE_TIER_LABELS)[number];
  /** index into the node's `feeTiers` / FEE_TIER_LABELS */
  k: number;
  label: string;
  color: string;
}
const CLASSIC_TIERS: ClassicTier[] = [
  { id: "fastest", k: 3, label: "FASTEST", color: "var(--r-50)" },
  { id: "fast",    k: 2, label: "FAST",    color: "var(--tk-accent)" },
  { id: "normal",  k: 1, label: "NORMAL",  color: "var(--g-50)" },
  { id: "slow",    k: 0, label: "SLOW",    color: "var(--c-50)" },
];

interface ClassicBuckets {
  /** the LISTED txs, per tier */
  byTier: Record<ClassicTier["id"], Tx[]>;
  /** The whole pool's count and bytes, per tier: the listed txs summed, or the
   *  server's own buckets while the list is cut. null = not known — no list was
   *  read, or it was cut and the node gave no tiers. Renders as an em-dash. */
  totals: Record<ClassicTier["id"], { tx_count: number; bytes: number } | null>;
  /** Per tier, how many of its txs a fee-sorted fill fits under the node's
   *  reported weight ceiling — the SAME cut walk the other views make. null
   *  when the node reported no ceiling, or while the list is cut (the fill of a
   *  part is not the fill of the pool, and the server gives no figure per
   *  tier); never a guess. */
  fitsByTier: Record<ClassicTier["id"], number> | null;
  /** the node's tiers this bucketing was made against ([] until known) */
  tiers: number[];
  /** txs no tier could classify because the node's tiers are not known yet */
  unclassified: number;
}

/** The node's tier for a tx, or null while the node's tiers are unknown. */
function classicTierOf(t: Tx, tiers: number[]): ClassicTier | null {
  const k = feeTierIndex(t.perB, tiers);
  return k < 0 ? null : CLASSIC_TIERS[3 - k];
}

function classicBucketByTier(data: MoneroLive): ClassicBuckets {
  const { mempool, pool, feeTiers: tiers, blockWeightLimit: weightLimit } = data;
  const byTier: ClassicBuckets["byTier"] = { fastest: [], fast: [], normal: [], slow: [] };
  let unclassified = 0;
  for (const t of mempool) {
    const c = classicTierOf(t, tiers);
    if (c) byTier[c.id].push(t); else unclassified++;
  }
  const total = (c: ClassicTier) =>
    pool ? pool.fee_histogram?.[c.k] ?? null
      : hasData(data.status.mempool) ? { tx_count: byTier[c.id].length, bytes: byTier[c.id].reduce((s, t) => s + t.size, 0) }
      : null;
  const [fastest, fast, normal, slow] = CLASSIC_TIERS.map(total);
  let fitsByTier: ClassicBuckets["fitsByTier"] = null;
  if (!pool && weightLimit > 0 && mempool.length) {
    fitsByTier = { fastest: 0, fast: 0, normal: 0, slow: 0 };
    let cum = 0;
    for (const t of [...mempool].sort((a, b) => b.perB - a.perB)) {
      if (cum + t.size > weightLimit) break;
      cum += t.size;
      const c = classicTierOf(t, tiers);
      if (c) fitsByTier[c.id]++;
    }
  }
  return { byTier, totals: { fastest, fast, normal, slow }, fitsByTier, tiers, unclassified };
}

/* ── 4-card fee hero ──────────────────────────────────────── */

const TIER_CARD_BASE: React.CSSProperties = {
  background: "var(--surface-raised)", border: "1px solid var(--rule)", borderRadius: 8, padding: "var(--sp-4)",
};
const LABEL_UP: React.CSSProperties = { fontSize: "var(--fs-label)", letterSpacing: "0.12em", textTransform: "uppercase" };
const DEPTH_ROW: React.CSSProperties = { display: "grid", gridTemplateColumns: "84px 1fr 80px 60px", gap: "var(--sp-3)", alignItems: "center" };
const DEPTH_TRACK: React.CSSProperties = { position: "relative", height: 18, background: "var(--line-d)", borderRadius: 3, overflow: "hidden" };
const PROJ_TRACK: React.CSSProperties = { height: 22, background: "var(--surface-sunk)", borderRadius: 5, overflow: "hidden", position: "relative", border: "1px solid var(--ink-10)" };
const BAR_ABS: React.CSSProperties = { position: "absolute", left: 0, top: 0, bottom: 0, width: "100%", transformOrigin: "left" };

export function ClassicFeeHero({ buckets, xmrUsd }: { buckets: ClassicBuckets; xmrUsd: number }) {
  const reduceMotion = useReducedMotion();
  const tierStats = React.useMemo(
    () => CLASSIC_TIERS.map((tier) => {
      const tx = buckets.byTier[tier.id];
      const rate = buckets.tiers.length === 4 ? buckets.tiers[tier.k] : null;
      const sample = tx.length ? [...tx].sort((a, b) => a.perB - b.perB)[Math.floor(tx.length / 2)] : null;
      const fits = buckets.fitsByTier ? buckets.fitsByTier[tier.id] : null;
      return { tier, total: buckets.totals[tier.id], rate, sample, fits };
    }),
    [buckets],
  );

  return (
    <section className="classic-tiers" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--sp-2)" }}>
      {tierStats.map(({ tier, total, rate, sample, fits }) => (
        <div key={tier.id} style={{
          ...TIER_CARD_BASE, borderTop: "3px solid " + tier.color,
          transition: reduceMotion ? "border-color var(--d-2) var(--e-standard)" : "transform var(--d-2) var(--e-standard), border-color var(--d-2) var(--e-standard)",
        }}
          onMouseEnter={(e) => { if (!reduceMotion) e.currentTarget.style.transform = "translateY(-2px)"; }}
          onMouseLeave={(e) => { if (!reduceMotion) e.currentTarget.style.transform = "translateY(0)"; }}>
          <div className="mono" style={{ fontSize: "var(--fs-mono)", fontWeight: 700, letterSpacing: "0.18em", color: tier.color, marginBottom: "var(--sp-2)" }}>{tier.label}</div>
          <div className="classic-tier-fig" style={{ display: "flex", alignItems: "baseline", gap: "var(--sp-1)", marginBottom: "var(--sp-1)" }}>
            <span className="mono" style={{ fontSize: 22, fontWeight: 500, color: "var(--ink-100)" }}>{rate != null ? Math.round(rate).toLocaleString() : "—"}</span>
            <span className="mono dim" style={LABEL_UP}>pcn/B</span>
          </div>
          <div className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--ink-80)", marginBottom: 3 }}>
            {sample
              ? <>≈ {sample.fee.toFixed(6)} XMR{xmrUsd > 0 ? <span className="dim classic-tier-usd"> · ${(sample.fee * xmrUsd).toFixed(4)}</span> : null}</>
              : <span className="dim">{total?.tx_count === 0 ? "no tx at this tier" : "—"}</span>}
          </div>
          <div className="mono classic-tier-foot" style={{ ...LABEL_UP, color: "var(--ink-40)" }}>
            <span className="classic-tier-foot__n">{total?.tx_count ?? "—"} tx</span>
            {fits != null ? <><span className="classic-tier-sep"> · </span><span className="classic-tier-foot__f">{fits} next block</span></> : null}
          </div>
        </div>
      ))}
    </section>
  );
}

/* ── pcn/B caption ───────────────────────────────────────── */

function ClassicCaption() {
  return (
    <div className="mono classic-caption" style={{
      fontSize: "var(--fs-body)", color: "var(--ink-60)", lineHeight: 1.55,
      padding: "var(--sp-2) var(--sp-3)", borderLeft: "2px solid color-mix(in srgb, var(--accent-structural) 50%, transparent)",
      background: "color-mix(in srgb, var(--accent-structural) 4%, transparent)", borderRadius: "0 4px 4px 0",
    }}>
      <b style={{ color: "var(--ink-100)" }}>pcn/B</b> = piconero per byte. One piconero is 10⁻¹² XMR — the smallest unit. Monero fees scale with transaction size in bytes; a typical 2-input transaction is ≈ 1.8 KB.
    </div>
  );
}

const CLASSIC_PANEL: React.CSSProperties = {
  background: "var(--surface-raised)",
  border: "1px solid var(--rule)",
  borderRadius: 8,
  padding: "var(--sp-3) var(--sp-4)",
};
const CHIP_BTN_BASE: React.CSSProperties = {
  appearance: "none",
  cursor: "pointer",
  padding: "3px 8px",
  borderRadius: 3,
  fontFamily: "var(--f-mono)",
  fontSize: "var(--fs-label)",
  letterSpacing: "0.1em",
  textTransform: "uppercase",
};
const chipStyle = (active: boolean, color = "var(--tk-accent)"): React.CSSProperties => ({
  ...CHIP_BTN_BASE,
  border: "1px solid " + (active ? color : "var(--ink-10)"),
  background: active ? "color-mix(in srgb, var(--accent-structural) 10%, transparent)" : "transparent",
  color: active ? color : "var(--ink-60)",
});

/* ── projected next-block strip ──────────────────────────── */

export function ClassicProjBlock({ buckets, data }: { buckets: ClassicBuckets; data: MoneroLive }) {
  const reduceMotion = useReducedMotion();
  const waiting = data.pool?.tx_count ?? data.mempool.length;
  const proj = projectedOf(data);
  const weightLimit = data.blockWeightLimit || 0;
  const fill = proj && weightLimit > 0 ? Math.min(1, proj.bytes / weightLimit) : null;
  const tip = chainTip(data);
  const nextHeight = tip > 0 ? tip + 1 : null;
  return (
    <div className="classic-panel" style={CLASSIC_PANEL}>
      <div className="classic-hd" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--sp-2)" }}>
        <span className="mono" style={{ fontSize: "var(--fs-mono)", letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--ink-60)" }}>
          Projected next block · {nextHeight != null ? `#${nextHeight.toLocaleString()}` : "—"}
        </span>
        <span className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--tk-accent)", letterSpacing: "0.06em" }}>
          <BlockEta data={data} prefix="ETA ~" />
        </span>
      </div>
      <div style={PROJ_TRACK}>
        {(() => {
          let offset = 0;
          return CLASSIC_TIERS.map((tier, i) => {
            const n = buckets.totals[tier.id]?.tx_count;
            const pct = n ? n / waiting : 0;
            const at = offset;
            offset += pct;
            const seg = Math.max(pct, 0.0001);
            return (
              <div key={tier.id} title={tier.label + " · " + (n ?? "—") + " tx"} style={{
                ...BAR_ABS, background: tier.color, opacity: waiting > 0 ? 0.78 : 0,
                transform: `translateX(${at * 100}%) scaleX(${seg})`,
                transition: reduceMotion ? "none" : "transform var(--d-4) var(--e-standard)",
              }}>
                {i < 3 && waiting > 0 ? (
                  <div style={{
                    position: "absolute", top: 0, bottom: 0, right: 0, width: 1,
                    background: "color-mix(in srgb, var(--bg-0) 40%, transparent)",
                    transformOrigin: "right", transform: `scaleX(${1 / seg})`, pointerEvents: "none",
                  }} />
                ) : null}
              </div>
            );
          });
        })()}
      </div>
      <div className="mono classic-hd" style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--fs-mono)", color: "var(--ink-60)", marginTop: "var(--sp-2)" }}>
        <span>{fill != null ? Math.round(fill * 100) + "% of block capacity" : "— capacity"}</span>
        <span>{proj ? `${proj.tx_count} tx · ${fmtBytes(proj.bytes)}${data.pool && proj.tx_count < waiting ? ` · ${waiting} waiting` : ""}` : "— tx · —"}</span>
      </div>
      <div className="mono" style={{ display: "flex", gap: "var(--sp-3)", fontSize: "var(--fs-label)", color: "var(--ink-40)", marginTop: "var(--sp-1)", flexWrap: "wrap" }}>
        {CLASSIC_TIERS.map((tier) => (
          <span key={tier.id} style={{ display: "flex", alignItems: "center", gap: "var(--sp-1)" }}>
            <span style={{ width: 8, height: 8, background: tier.color, borderRadius: 2 }} />
            {tier.label} {buckets.totals[tier.id]?.tx_count ?? "—"}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── fee depth (DOM bars) ────────────────────────────────── */

export function ClassicFeeDepth({ buckets }: { buckets: ClassicBuckets }) {
  const reduceMotion = useReducedMotion();
  const total = CLASSIC_TIERS.reduce((a, tier) => a + (buckets.totals[tier.id]?.bytes ?? 0), 0) || 1;
  return (
    <div className="classic-panel" style={CLASSIC_PANEL}>
      <div className="classic-hd" style={{ display: "flex", justifyContent: "space-between", marginBottom: "var(--sp-3)" }}>
        <span className="mono" style={{ ...LABEL_UP, letterSpacing: "0.16em", color: "var(--ink-60)" }}>Fee depth</span>
        <span className="mono dim" style={LABEL_UP}>by tier · % of mempool weight</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--sp-2)" }}>
        {CLASSIC_TIERS.map((tier) => {
          const bytes = buckets.totals[tier.id]?.bytes;
          const pct = (bytes ?? 0) / total;
          const barScale = Math.max(0.02, pct);
          return (
            <div key={tier.id} className="classic-depth-row" style={DEPTH_ROW}>
              <span className="mono" style={{ fontSize: "var(--fs-label)", color: tier.color, letterSpacing: "0.12em", fontWeight: 600 }}>{tier.label}</span>
              <div style={DEPTH_TRACK}>
                <div style={{
                  ...BAR_ABS, transform: `scaleX(${barScale})`, opacity: bytes == null ? 0 : 1,
                  background: `linear-gradient(90deg, color-mix(in srgb, ${tier.color} 25%, transparent), color-mix(in srgb, ${tier.color} 93%, transparent))`,
                  transition: reduceMotion ? "none" : "transform var(--d-4) var(--e-standard)",
                }}>
                  <div style={{
                    position: "absolute", inset: 0, transformOrigin: "right", transform: `scaleX(${1 / barScale})`,
                    boxShadow: `0 0 8px color-mix(in srgb, ${tier.color} 33%, transparent)`, pointerEvents: "none",
                  }} />
                </div>
              </div>
              <span className="mono dim" style={{ fontSize: "var(--fs-mono)", textAlign: "right" }}>{fmtBytes(bytes)}</span>
              <span className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--ink-100)", textAlign: "right" }}>{bytes == null ? "—" : `${(pct * 100).toFixed(1)}%`}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── live tx feed ────────────────────────────────────────── */

// Keyframes for a newly-arrived row's enter transition. Defined inline (NOT in
// styles.css, which this file doesn't own) and named `classic-tx-enter-kf` —
// deliberately distinct from styles.css's `glide-enter-kf` (verify-glide.mjs
// counts that exact name; a collision would silently corrupt an already-green
// gate). Applying the class is gated in JS via useReducedMotion() below, so
// both mechanisms honour prefers-reduced-motion.
// D0651/D0652: 0.4s tie → var(--d-4) (round-half-up, same as styles.css:.panel). `ease-out`
// kept literal, not mapped to var(--e-decel) — see mempool-shared.tsx's TrackChip comment
// for the numeric reconciliation (sampled ~0.05-0.15 apart in x, a real curve difference).
const CLASSIC_TX_ENTER_CSS = `
@keyframes classic-tx-enter-kf {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
}
.classic-tx-enter { animation: classic-tx-enter-kf var(--d-4) ease-out; }
`;

type FeedSort = "age" | "perB" | "size";
type FeedTierFilter = "all" | ClassicTier["id"];

export interface ClassicTxFeedProps {
  mempool: Tx[];
  /** the whole pool's count while `mempool` is only a part of it, or words where nobody knows it; else null */
  waiting: number | string | null;
  onPickTx: (id: string) => void;
  tiers: number[];
  trackedTxId: string | null;
  status: FeedStatusMap;
}

const FEED_ROW: React.CSSProperties = {
  fontSize: "var(--fs-mono)", padding: "var(--sp-2)", borderBottom: "1px solid var(--line-d)",
  cursor: "pointer", transition: "background var(--d-2) var(--e-standard)", fontFamily: "var(--f-mono)",
};
const TRACKED_ROW: React.CSSProperties = {
  ...FEED_ROW,
  background: "color-mix(in srgb, var(--tk-accent) 10%, transparent)",
  boxShadow: "inset 2px 0 0 var(--tk-accent)",
};
const FEED_HEAD: React.CSSProperties = {
  fontSize: "var(--fs-label)", letterSpacing: "0.14em", textTransform: "uppercase",
  color: "var(--ink-40)", padding: "var(--sp-1) var(--sp-2)", borderBottom: "1px solid var(--rule)",
};
const PHASE_VIEW: Record<string, readonly [string, string]> = {
  live: ["var(--g-50)", "polling · 3s"],
  stale: ["var(--y-50)", "stale · last good"],
  error: ["var(--r-50)", "node unreachable"],
};

export function ClassicTxFeed({ mempool, waiting, onPickTx, tiers, trackedTxId, status }: ClassicTxFeedProps) {
  const [tierFilter, setTierFilter] = React.useState<FeedTierFilter>("all");
  const [sortBy, setSortBy] = React.useState<FeedSort>("age");
  const [showAll, setShowAll] = React.useState(false);
  const reduceMotion = useReducedMotion();

  const filtered = React.useMemo(() => {
    const base = tierFilter === "all" ? mempool : mempool.filter((t) => classicTierOf(t, tiers)?.id === tierFilter);
    return [...base].sort((a, b) =>
      sortBy === "perB" ? b.perB - a.perB : sortBy === "size" ? b.size - a.size : (a.age ?? Infinity) - (b.age ?? Infinity),
    );
  }, [mempool, tiers, tierFilter, sortBy]);

  const DEFAULT_CAP = 14;
  const trackedId = trackedTxId?.toLowerCase();
  const base = showAll ? filtered : filtered.slice(0, DEFAULT_CAP);
  const pinned = trackedId && !base.some((t) => t.id.toLowerCase() === trackedId)
    ? mempool.find((t) => t.id.toLowerCase() === trackedId)
    : undefined;
  const rows = pinned ? [pinned, ...base] : base;
  const phase = status.mempool.phase;
  const [statusLedColor, statusLabel] = PHASE_VIEW[phase] ?? ["var(--ink-40)", "connecting…"];
  const noList = noPoolList(status.mempool);

  const seenIds = React.useRef<Set<string>>(new Set());
  const newIds = React.useMemo(() => {
    const fresh = new Set<string>();
    for (const t of rows) if (!seenIds.current.has(t.id)) fresh.add(t.id);
    return fresh;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mempool]);
  React.useEffect(() => {
    seenIds.current = new Set(rows.map((t: Tx) => t.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mempool]);

  return (
    <div className="classic-panel classic-txfeed" style={{ ...CLASSIC_PANEL, padding: "var(--sp-3)" }}>
      <style>{CLASSIC_TX_ENTER_CSS}</style>
      <div className="classic-hd" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--sp-2)", marginBottom: "var(--sp-2)", flexWrap: "wrap" }}>
        <span className="mono" style={{ fontSize: "var(--fs-label)", letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--ink-60)", display: "flex", alignItems: "center", gap: "var(--sp-2)" }}>
          <NodeProvenance source="node" keys={["mempool"]} status={status} inline />
          {!hasData(status.mempool) ? "— tx in mempool"
            : `showing ${rows.length} of ${filtered.length} ${waiting == null ? "" : `listed · ${waiting} `}tx in mempool`}
        </span>
        <span className="mono dim" style={{ fontSize: "var(--fs-label)", letterSpacing: "0.12em", textTransform: "uppercase", display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            className={"led" + (phase === "live" || phase === "stale" ? " pulse" : "")}
            style={{ background: statusLedColor, boxShadow: phase === "loading" ? "none" : `0 0 4px ${statusLedColor}` }}
          />
          {noList ? NO_LIST_LABEL : statusLabel}
        </span>
      </div>
      {mempool.length > 0 ? (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--sp-2)", flexWrap: "wrap", marginBottom: "var(--sp-2)", paddingBottom: "var(--sp-2)", borderBottom: "1px dashed var(--line-d)" }}>
          <div role="group" aria-label="Filter by fee tier" style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {(["all", ...CLASSIC_TIERS.map((t) => t.id)] as FeedTierFilter[]).map((fid) => {
              const active = tierFilter === fid;
              const meta = CLASSIC_TIERS.find((t) => t.id === fid);
              return (
                <button key={fid} type="button" aria-pressed={active} onClick={() => setTierFilter(fid)}
                  style={chipStyle(active, meta?.color)}>
                  {fid}
                </button>
              );
            })}
          </div>
          <div role="group" aria-label="Sort transactions" style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <span className="mono dim" style={{ fontSize: "var(--fs-label)", letterSpacing: "0.1em", textTransform: "uppercase", marginRight: 2 }}>Sort</span>
            {([["age", "Recent"], ["perB", "Fee/B"], ["size", "Size"]] as const).map(([sid, label]) => (
              <button key={sid} type="button" aria-pressed={sortBy === sid} onClick={() => setSortBy(sid)}
                style={chipStyle(sortBy === sid)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="table-scroll"><div className="mp-txbody">
      <div style={FEED_HEAD} className="mono mp-txgrid">
        <span>TXID</span><span>Size</span><span>Fee · XMR</span><span>Pcn/B</span><span>Tier</span><span>Age</span>
      </div>
      <div>
        {rows.length > 0 ? rows.map((t: Tx) => {
          const tier = classicTierOf(t, tiers);
          const isTracked = t.id.toLowerCase() === trackedId;
          const entering = !reduceMotion && !isTracked && newIds.has(t.id);
          return (
            <div
              key={t.id}
              role="button"
              tabIndex={0}
              aria-current={isTracked ? "true" : undefined}
              aria-label={`Inspect${isTracked ? " tracked" : ""} transaction ${ShortHash(t.id)}, ${Math.round(t.perB)} piconero per byte`}
              onClick={() => onPickTx(t.id)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPickTx(t.id); } }}
              data-tracked-tx={isTracked ? t.id : undefined}
              data-track-idiom={isTracked ? "classic" : undefined}
              className={"mp-txgrid" + (isTracked ? " is-tracked" : "") + (entering ? " classic-tx-enter" : "")}
              onAnimationEnd={(e) => e.currentTarget.classList.remove("classic-tx-enter")}
              style={isTracked ? TRACKED_ROW : FEED_ROW}
              onMouseEnter={(e) => { if (!isTracked) e.currentTarget.style.background = "var(--line-d)"; }}
              onMouseLeave={(e) => { if (!isTracked) e.currentTarget.style.background = ""; }}>
              <span style={{ color: isTracked ? "var(--tk-accent)" : "var(--c-50)" }}>{ShortHash(t.id)}</span>
              <span style={{ color: "var(--ink-80)" }}>{fmtBytes(t.size)}</span>
              <span style={{ color: "var(--tk-accent)" }}>{t.fee.toFixed(7)}</span>
              <span style={{ color: "var(--ink-80)" }}>{Math.round(t.perB).toLocaleString()}</span>
              {tier ? (
                <span style={{ display: "flex", alignItems: "center", gap: "var(--sp-1)", color: tier.color, fontSize: "var(--fs-label)", letterSpacing: "0.14em" }}>
                  <span style={{ width: 7, height: 7, borderRadius: 4, background: tier.color, boxShadow: "0 0 4px " + tier.color }} />
                  {tier.label}
                </span>
              ) : <span className="dim">—</span>}
              <span style={{ color: "var(--ink-60)" }}>{fmtAgeS(t.age)}</span>
            </div>
          );
        }) : (
          <div className="mono dim" style={{ padding: "var(--sp-4) var(--sp-2)", fontSize: "var(--fs-mono)" }}>
            {!hasData(status.mempool)
              ? noList ? NO_LIST : "Awaiting mempool snapshot from node…"
              : tierFilter !== "all" && mempool.length > 0
                ? `No ${waiting == null ? "" : "listed "}transactions currently in the ${tierFilter.toUpperCase()} tier.`
                : "Mempool is currently clear — 0 unconfirmed transactions waiting."}
          </div>
        )}
      </div>
      </div></div>
      {filtered.length > DEFAULT_CAP ? (
        <div style={{ marginTop: "var(--sp-2)", display: "flex", justifyContent: "center" }}>
          <button type="button" onClick={() => setShowAll((v) => !v)}
            style={{ ...CHIP_BTN_BASE, background: "transparent", border: "1px solid var(--ink-20)", color: "var(--ink-80)", padding: "var(--sp-1) var(--sp-3)" }}>
            {showAll ? `Show top ${DEFAULT_CAP}` : `Show all ${filtered.length} ${waiting == null ? "" : "listed "}transactions`}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export interface ClassicLandingProps {
  data: MoneroLive;
  onPickTx: (id: string) => void;
  trackedTxId: string | null;
}

export function ClassicLanding({ data, onPickTx, trackedTxId }: ClassicLandingProps) {
  const buckets = React.useMemo(
    () => classicBucketByTier(data),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.mempool, data.pool, data.feeTiers, data.blockWeightLimit, data.status.mempool.at === null],
  );
  return (
    <div className="classic-landing" style={{ padding: "20px var(--sp-5) var(--sp-7)", display: "flex", flexDirection: "column", gap: "var(--sp-3)" }}>
      <ClassicFeeHero buckets={buckets} xmrUsd={data.price || 0} />
      <ClassicCaption />
      <ClassicProjBlock buckets={buckets} data={data} />
      <ClassicFeeDepth buckets={buckets} />
      <ClassicTxFeed mempool={data.mempool} waiting={data.pool && (data.pool.tx_count ?? "a part of the")} onPickTx={onPickTx} tiers={buckets.tiers} trackedTxId={trackedTxId} status={data.status} />
    </div>
  );
}
