// mempool/tx-detail.tsx — full-fidelity Monero transaction + block inspectors,
// driven by REAL node data (api/xmr.js → monerod get_transactions / get_block /
// get_outs). Every figure on screen comes from the node. Amounts are hidden by
// RingCT and are never a number.
//
// Confirmations come from the ONE accessor `confOf` (mempool/conf.ts), fed the
// REAL block height the node reports — so a txid copied into a public explorer
// matches the block height + confirmation count shown here.
//
// The synthesised path (former txSynthFromId/blockSynth) is gone: data fetching
// lives in mempool/live-detail.ts; this module renders it with explicit
// loading / error / placeholder states.

import * as React from "react";
import { getJSON } from "@/data/http";
import { Stat, NodeProvenance } from "@/design/primitives";
import { usePendingDelay } from "@/design/usePendingDelay";
import { chainTip } from "@/mempool/conf";
import type { ApiBlockDetail } from "@/mempool/detail-map";
import {
  useLiveTx,
  useLiveBlock,
  useLiveDecoys,
  detailPhase,
  type RealTxView,
  type RealBlockView,
} from "@/mempool/live-detail";
import type { MoneroLive } from "@/data/types";

/* ─── shared atoms ─────────────────────────────────────────────── */

const WRAP_PAD: React.CSSProperties = { padding: "20px 28px 60px" };
const HEAD_GRID: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "1fr auto", gap: "var(--sp-5)",
  alignItems: "flex-start", paddingBottom: "var(--sp-4)", borderBottom: "1px solid var(--rule)",
};
const GRID_6: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "var(--sp-2)" };
const GRID_2: React.CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--sp-3)" };
const H2_HERO: React.CSSProperties = { margin: "var(--sp-1) 0 0", fontSize: 36, fontWeight: 400, lineHeight: 1, color: "var(--tk-accent)" };
const MONO_FS: React.CSSProperties = { fontSize: "var(--fs-mono)" };
const BODY_FS: React.CSSProperties = { fontSize: "var(--fs-body)", lineHeight: 1.55 };
const EXTRA_CODE: React.CSSProperties = {
  fontSize: "var(--fs-mono)", color: "var(--ink-60)", display: "block", padding: "var(--sp-2)",
  background: "var(--surface-sunk)", borderRadius: 3, wordBreak: "break-all", maxHeight: 80, overflow: "auto",
};
const DECOY_GRID: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "auto 1fr 90px 80px 70px", gap: "var(--sp-2)",
  fontFamily: "var(--f-mono)", fontSize: "var(--fs-mono)", alignItems: "center",
};
const btn = (extra?: React.CSSProperties): React.CSSProperties =>
  Object.assign(
    { appearance: "none", cursor: "pointer", background: "transparent", border: "1px solid var(--ink-20)", borderRadius: 3, fontFamily: "var(--f-mono)" },
    extra,
  );
const BTN_CTRL = btn({ color: "var(--ink-60)", padding: "var(--sp-1) var(--sp-3)", fontSize: "var(--fs-mono)" });
const BTN_CTRL_MB = btn({ color: "var(--ink-60)", padding: "var(--sp-1) var(--sp-3)", fontSize: "var(--fs-mono)", marginBottom: "var(--sp-4)" });
const BTN_LABEL = btn({
  color: "var(--ink-60)", padding: "var(--sp-1) var(--sp-3)",
  fontSize: "var(--fs-label)", letterSpacing: "0.1em", textTransform: "uppercase",
});
const BTN_LINK = btn({
  border: 0, padding: 0, textAlign: "left", color: "var(--c-50)",
  fontSize: "var(--fs-mono)", textDecoration: "underline", textUnderlineOffset: 3, wordBreak: "break-all",
});
const CARD_PLAIN: React.CSSProperties = { padding: "var(--sp-3) var(--sp-4)", border: "1px solid var(--rule)", borderRadius: 4 };
const CARD_RAISED: React.CSSProperties = { padding: "var(--sp-3) var(--sp-4)", border: "1px solid var(--rule)", borderRadius: 4, background: "var(--surface-raised)" };
const BADGE_CHIP: React.CSSProperties = {
  padding: "var(--sp-1) var(--sp-2)", border: "1px solid var(--g-50)", color: "var(--g-50)",
  background: "color-mix(in srgb, var(--status-up) 6%, transparent)", borderRadius: 3,
  fontFamily: "var(--f-mono)", fontSize: "var(--fs-label)", letterSpacing: "0.1em", textTransform: "uppercase",
};
const PRE_RPC: React.CSSProperties = {
  marginTop: "var(--sp-2)", padding: "var(--sp-3)", background: "var(--surface-sunk)", border: "1px solid var(--rule)",
  borderRadius: 3, color: "var(--c-50)", fontFamily: "var(--f-mono)", fontSize: "var(--fs-mono)", lineHeight: 1.5, overflow: "auto", maxHeight: 440,
};

function CopyBtn({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = React.useState(false);
  const onCopy = () => {
    try {
      navigator.clipboard?.writeText?.(text).then(
        () => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        },
        () => {},
      );
    } catch {
      /* clipboard permission denied in hardened / non-secure context */
    }
  };
  const c = copied ? "var(--g-50)" : "var(--ink-60)";
  return (
    <button
      type="button"
      className="mp-ctrl"
      onClick={onCopy}
      style={btn({
        borderColor: copied ? "var(--g-50)" : "var(--ink-20)", color: c, padding: "3px var(--sp-2)",
        fontSize: "var(--fs-label)", letterSpacing: "0.1em",
      })}
      title={"Copy " + label}
    >
      {copied ? "COPIED" : "COPY"}
    </button>
  );
}

interface DKVProps {
  k: string;
  v: React.ReactNode;
  mono?: boolean;
  tone?: "acc" | "purple" | "cyan" | "dim";
  copy?: string;
  wrap?: boolean;
}

function DKV({ k, v, mono = true, tone, copy, wrap }: DKVProps) {
  return (
    <div className={"dkv " + (tone || "")} style={{
      display: "grid", gap: "var(--sp-3)", padding: "var(--sp-2) 0",
      borderBottom: "1px dashed var(--ink-10)", alignItems: "baseline",
      gridTemplateColumns: copy || wrap ? "180px 1fr auto" : "180px 1fr",
    }}>
      <div className="kicker" style={{ color: "var(--ink-40)" }}>{k}</div>
      <div className={mono ? "mono" : "serif"} style={{
        fontSize: mono ? "var(--fs-mono)" : "var(--fs-body)",
        color: (tone && TONE_COLOR[tone]) || "var(--ink-100)",
        wordBreak: "break-all", lineHeight: 1.55,
      }}>{v}</div>
      {copy ? <CopyBtn text={copy} label={k} /> : null}
    </div>
  );
}

interface SectionProps {
  title: React.ReactNode;
  right?: React.ReactNode;
  kicker?: React.ReactNode;
  children: React.ReactNode;
}

const TONE_COLOR: Record<string, string> = {
  acc: "var(--tk-accent)", purple: "var(--p-50)", cyan: "var(--c-50)", dim: "var(--ink-60)",
};
const SEC_HD: React.CSSProperties = {
  display: "flex", alignItems: "baseline", justifyContent: "space-between",
  marginBottom: "var(--sp-2)", gap: "var(--sp-4)", paddingBottom: "var(--sp-1)", borderBottom: "1px solid var(--rule)",
};
const SEC_H3: React.CSSProperties = { margin: 0, fontSize: 18, fontWeight: 400, color: "var(--ink-100)" };

function Section({ title, right, children, kicker }: SectionProps) {
  return (
    <section style={{ marginTop: 20 }}>
      <div className="classic-hd" style={SEC_HD}>
        <div>
          {kicker ? <div className="kicker" style={{ marginBottom: "var(--sp-1)" }}>{kicker}</div> : null}
          <h3 className="serif" style={SEC_H3}>{title}</h3>
        </div>
        {right ? <div className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--ink-60)" }}>{right}</div> : null}
      </div>
      {children}
    </section>
  );
}

function PrivacyBadges({ tx }: { tx: RealTxView }) {
  const badges = tx.isCoinbase
    ? ["Coinbase · miner_tx", ...(tx.hasViewTags ? ["View Tags"] : []), "Stealth"]
    : [
        tx.rctType >= 5 ? "CLSAG" : tx.rctType >= 1 ? "MLSAG" : "Pre-RingCT",
        ...(tx.rctType === 6 ? ["BP+"] : tx.rctType >= 3 ? ["Bulletproofs"] : tx.rctType >= 1 ? ["Borromean"] : []),
        ...(tx.hasViewTags ? ["View Tags"] : []),
        "Stealth",
        ...(tx.rctType > 0 ? ["Dandelion++"] : []),
      ];
  return <>{badges.map((b) => <span key={b} style={BADGE_CHIP}>{b}</span>)}</>;
}

const BackBtn = ({ onBack, mb = true }: { onBack?: () => void; mb?: boolean }) => onBack ? (
  <button type="button" onClick={onBack} className="mp-backbtn" aria-label="Close detail and return to the mempool"
    style={mb ? BTN_CTRL_MB : BTN_CTRL}>← Back</button>
) : null;

function RawRpcSection({ kicker, payload, call }: { kicker: string; payload: unknown; call: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Section title="Raw RPC" kicker={kicker}>
      <button type="button" className="mp-ctrl" onClick={() => setOpen((s) => !s)} style={BTN_LABEL}>
        {open ? "▼ Hide JSON" : "▶ Show JSON"}
      </button>
      {open ? <pre style={PRE_RPC}>{JSON.stringify(payload, null, 2)}</pre> : null}
      <DKV k="rpc call" v={<code style={{ color: "var(--ink-80)" }}>{call}</code>} />
    </Section>
  );
}

const fmtKB = (b: number | null) => b == null ? "—" : (b / 1024).toFixed(2);
const fmtAge = (s: number | null) => s == null ? "—" : s < 60 ? s + "s" : Math.floor(s / 60) + "m " + (s % 60) + "s";

/* ─── stateful wrappers (loading / error / ready) ──────────────── */

function DetailShell({ onBack, kicker, head, waiting, showPending, errText }: {
  onBack?: () => void; kicker: string; head: React.ReactNode; waiting: boolean; showPending: boolean; errText: string;
}) {
  return (
    <div style={WRAP_PAD}>
      <BackBtn onBack={onBack} />
      <div className="kicker">{kicker}</div>
      {head}
      {waiting ? <>{showPending ? (
        <div className="mono dim" style={{ marginTop: "var(--sp-3)", fontSize: "var(--fs-mono)", display: "flex", alignItems: "center", gap: "var(--sp-2)" }}>
          <span className="led pulse" /> resolving from the node…
        </div>
      ) : null}</> : (
        <div style={{ marginTop: "var(--sp-4)", padding: "var(--sp-4)", border: "1px solid var(--rule)", borderRadius: 4, background: "var(--surface-raised)" }}>
          <div className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--tk-accent)", marginBottom: "var(--sp-1)" }}>Not returned by the node</div>
          <div className="mono dim" style={BODY_FS}>{errText} No data is shown rather than invented values.</div>
        </div>
      )}
    </div>
  );
}

export function LiveTxDetail({ txid, data, onBack, onSelectBlock }: {
  txid: string;
  data: MoneroLive;
  onBack?: () => void;
  onSelectBlock?: (height: number) => void;
}) {
  const { status, tx } = useLiveTx(txid, data);
  const [probingBlock, setProbingBlock] = React.useState(false);

  React.useEffect(() => {
    if (status !== "error" || !onSelectBlock || !/^[0-9a-f]{64}$/i.test(txid)) return;
    let alive = true;
    setProbingBlock(true);
    getJSON<ApiBlockDetail>(`/api/xmr/block/${txid.toLowerCase()}`)
      .then((blk) => {
        if (!alive) return;
        setProbingBlock(false);
        if (blk && typeof blk.height === "number") onSelectBlock(blk.height);
      })
      .catch(() => { if (alive) setProbingBlock(false); });
    return () => { alive = false; };
  }, [status, txid, onSelectBlock]);

  const waiting = status === "loading" || probingBlock;
  const showPending = usePendingDelay(waiting);
  if (waiting || status === "error" || !tx) {
    return (
      <DetailShell
        onBack={onBack}
        kicker="Transaction"
        head={<div className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--c-50)", marginTop: "var(--sp-1)", wordBreak: "break-all" }}>{txid}</div>}
        waiting={waiting}
        showPending={showPending}
        errText="The node did not return this transaction or block hash. It may be unpropagated, pruned, or the RPC relay is unreachable."
      />
    );
  }
  return <FullTxDetail tx={tx} data={data} txStatus={status} onBack={onBack} onSelectBlock={onSelectBlock} />;
}

export function LiveBlockDetail({ height, data, onBack, onPickTx, onSelectBlock }: {
  height: number;
  data: MoneroLive;
  onBack?: () => void;
  onPickTx?: (id: string, blockHeight: number) => void;
  onSelectBlock?: (height: number) => void;
}) {
  const { status, block } = useLiveBlock(height, data);
  const showPending = usePendingDelay(status === "loading");
  if (status === "loading" || status === "error" || !block) {
    return (
      <DetailShell
        onBack={onBack}
        kicker="Block"
        head={<h2 className="serif acc" style={H2_HERO}>#{height.toLocaleString()}</h2>}
        waiting={status === "loading"}
        showPending={showPending}
        errText="The node did not return this block. The RPC relay may be unreachable."
      />
    );
  }
  return <FullBlockDetail block={block} data={data} blockStatus={status} onBack={onBack} onPickTx={onPickTx} onSelectBlock={onSelectBlock} />;
}

/* ─── FULL TX DETAIL ───────────────────────────────────────────── */

export function FullTxDetail({ tx, data, txStatus, onBack, onSelectBlock }: {
  tx: RealTxView;
  data: MoneroLive;
  txStatus: "loading" | "ready" | "error";
  onBack?: () => void;
  onSelectBlock?: (height: number) => void;
}) {
  const [openIn, setOpenIn] = React.useState(0);
  const [wantDecoys, setWantDecoys] = React.useState(false);
  const decoys = useLiveDecoys(tx.id, wantDecoys);
  const showDecoysPending = usePendingDelay(decoys.status === "loading");

  const remaining = Math.max(0, 10 - tx.confirmations);

  return (
    <div style={WRAP_PAD}>
      <BackBtn onBack={onBack} />

      {/* Header */}
      <div style={HEAD_GRID}>
        <div>
          <div className="kicker">{tx.isCoinbase ? "Coinbase Transaction · Block Reward" : "Transaction"}</div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--sp-2)", marginTop: "var(--sp-1)", flexWrap: "wrap" }}>
            <div className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--c-50)", wordBreak: "break-all", lineHeight: 1.4 }}>{tx.id}</div>
            <CopyBtn text={tx.id} label="txid" />
          </div>
          <div style={{ display: "flex", gap: "var(--sp-3)", marginTop: "var(--sp-2)", fontFamily: "var(--f-mono)", fontSize: "var(--fs-mono)", color: "var(--ink-60)", flexWrap: "wrap", alignItems: "center" }}>
            <span>v{tx.version}</span><span>·</span>
            <span>rct_type: <b style={{ color: "var(--p-50)" }}>{tx.rctType}</b> ({tx.rctTypeLabel})</span><span>·</span>
            {tx.inMempool ? <span>in mempool</span> : tx.blockHeight != null && onSelectBlock ? (
              <button type="button" className="mp-ctrl" onClick={() => onSelectBlock(tx.blockHeight!)}
                style={BTN_LINK}>
                in block #{tx.blockHeight.toLocaleString()} ↗
              </button>
            ) : <span>{tx.blockHeight != null ? `in block #${tx.blockHeight.toLocaleString()}` : "confirmed"}</span>}
            {tx.inMempool && tx.firstSeen ? <><span>·</span><span>seen {Math.max(0, Math.floor(Date.now() / 1000) - tx.firstSeen)}s ago</span></> : null}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "var(--sp-1)" }}>
          <span className={"pill " + (!tx.inMempool && tx.confirmations >= 10 ? "live" : "warn")}>
            <span className="led pulse" />
            {tx.inMempool ? "MEMPOOL" : tx.confirmations >= 10 ? "UNLOCKED" : "CONFIRMING"}
          </span>
          <span className="mono dim" style={MONO_FS}>{tx.confirmations}/10 confirmations</span>
        </div>
      </div>

      {/* KPI tiles (all real; size/fee null → "—") */}
      <Section title="Summary" kicker={<>Top-line <NodeProvenance source="node" bare phase={detailPhase(txStatus)} /></>}>
        <div style={GRID_6}>
          {([
            tx.isCoinbase
              ? ["Miner reward", tx.minerReward != null ? tx.minerReward.toFixed(6) : "—", "XMR (public)", "acc"]
              : ["Fee", tx.fee != null ? tx.fee.toFixed(7) : "—", "XMR", "acc"],
            ["Fee rate", tx.isCoinbase ? "—" : (tx.feePerB != null ? tx.feePerB.toFixed(2) : "—"), tx.isCoinbase ? "coinbase" : "piconero / B"],
            ["Size", fmtKB(tx.sizeBytes), "KB"],
            ["Ring size", tx.ringSize, tx.isCoinbase ? "no ring (gen)" : "members", "p"],
            ["Inputs", tx.isCoinbase ? 0 : (tx.inputs.length || tx.outputs.length ? tx.inputs.length : "—"), tx.isCoinbase ? "block gen" : "× ring " + tx.ringSize],
            ["Outputs", tx.outputs.length || "—", "one-time"],
          ] as [string, React.ReactNode, string, ("acc" | "p")?][]).map(([k, v, sub, tone]) => (
            <Stat key={k} k={k} v={v} sub={sub} tone={tone} />
          ))}
        </div>
      </Section>

      {/* Privacy strip */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--sp-3)", padding: "var(--sp-3) var(--sp-4)", border: "1px solid var(--g-50)", borderRadius: 4, marginTop: "var(--sp-4)", background: "color-mix(in srgb, var(--status-up) 5%, transparent)", flexWrap: "wrap" }}>
        <span style={{ color: "var(--g-50)", fontSize: 22, lineHeight: 1 }}>✓</span>
        <div>
          <div className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--ink-100)" }}>
            {tx.isCoinbase ? "Monero coinbase emission" : "Monero protocol privacy"}
            <span className="up" style={{ marginLeft: "var(--sp-2)", fontSize: "var(--fs-label)", letterSpacing: "0.12em" }}>
              {tx.isCoinbase ? "CONSENSUS AUDITABLE" : "ALWAYS-ON"}
            </span>
          </div>
          <div className="mono dim" style={{ fontSize: "var(--fs-mono)", marginTop: "var(--sp-1)", letterSpacing: "0.04em" }}>
            {tx.isCoinbase
              ? "miner reward + fees · recipient hidden (stealth address) · emission public for supply audit"
              : "sender hidden (ring signature) · recipient hidden (stealth address) · value hidden (RingCT)"}
          </div>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", gap: "var(--sp-1)", flexWrap: "wrap" }}><PrivacyBadges tx={tx} /></div>
      </div>

      {/* Confirmation panel */}
      <Section title="Confirmation status" kicker="10-conf unlock"
        right={<NodeProvenance source="session" keys={["blocks"]} status={data.status} />}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--sp-3)" }}>
          <Stat k="of 10 confirmations" v={tx.confirmations} tone="acc" big />
          <Stat k="Blocks remaining" v={remaining} big />
          <Stat k="Per-block target" v="~2:00" big />
          <Stat k="Until full unlock" v={"~" + remaining * 2 + ":00"} big />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--sp-1)", marginTop: "var(--sp-4)" }}>
          {Array.from({ length: 11 }, (_, i) => {
            const on = i <= tx.confirmations;
            const glow = on ? "0 0 4px var(--c-50)" : "none";
            return (
              <React.Fragment key={i}>
                {i > 0 ? <div style={{ flex: 1, height: 2, background: on ? "var(--c-50)" : "var(--ink-10)", boxShadow: glow }} /> : null}
                <div style={{ width: 12, height: 12, borderRadius: 6, background: on ? "var(--c-50)" : "transparent", border: "1px solid " + (on ? "var(--c-50)" : "var(--ink-20)"), boxShadow: glow }} />
              </React.Fragment>
            );
          })}
        </div>
        <div className="mono dim" style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--fs-mono)", marginTop: "var(--sp-1)" }}>
          <span>{tx.inMempool ? "in mempool · pending · 0/10 · awaiting first block" : `${tx.confirmations} of 10 — ${remaining} more until unlock`}</span>
          <span>~2 min/block target · updated live</span>
        </div>
      </Section>

      {/* Mempool first-seen (real receive_time only; no fabricated peers/propagation) */}
      {tx.inMempool ? (
        <Section title="Mempool" kicker="Dandelion++ stem + fluff">
          <DKV k="First seen (this node)" v={tx.firstSeen ? new Date(tx.firstSeen * 1000).toISOString() : "—"} mono />
          <div className="mono dim" style={{ fontSize: "var(--fs-body)", marginTop: "var(--sp-2)", lineHeight: 1.55 }}>
            Origin IP is obscured by Dandelion++ (stem then fluff). Per-peer relay counts and propagation
            latency are not exposed by the node RPC and are not shown.
          </div>
        </Section>
      ) : null}

      {/* tx_extra — raw hex is real; parsed sub-fields are not decoded here */}
      <Section title="tx_extra" kicker="On-chain metadata" right={<span>{tx.extraSize} bytes</span>}>
        {tx.extraHex ? (
          <DKV k="raw_extra_hex"
            v={<code style={EXTRA_CODE}>{tx.extraHex}</code>}
            copy={tx.extraHex} />
        ) : <DKV k="raw_extra_hex" v="(empty)" tone="dim" />}
        <div className="mono dim" style={{ fontSize: "var(--fs-body)", marginTop: "var(--sp-1)" }}>
          tx_pubkey / payment_id live inside this blob; they are not decoded client-side.
        </div>
      </Section>

      {/* Inputs */}
      <Section
        title={tx.isCoinbase ? "Inputs · Coinbase Generation" : `Inputs · ${tx.inputs.length}`}
        kicker={tx.isCoinbase ? "Block subsidy · vin[0].gen" : `Ring signatures (${tx.rctType >= 5 ? "CLSAG" : "MLSAG"})`}
        right={<span>{tx.isCoinbase ? `gen height #${(tx.genHeight ?? tx.blockHeight ?? 0).toLocaleString()}` : `${tx.ringSize}-member ring · commitment hidden`}</span>}
      >
        {tx.isCoinbase ? (
          <div className="mono dim" style={CARD_RAISED}>
            Coinbase miner transaction for block #{(tx.genHeight ?? tx.blockHeight ?? 0).toLocaleString()} — mints the block reward plus fees directly into stealth output(s), spending no prior outputs and carrying no ring decoys.
          </div>
        ) : (
          <>
            {tx.inputs.length > 1 ? (
              <div style={{ display: "flex", gap: "var(--sp-1)", marginBottom: "var(--sp-2)", flexWrap: "wrap" }}>
                {tx.inputs.map((_, i) => (
                  <button key={i} type="button" className="mp-ctrl" onClick={() => setOpenIn(i)}
                    style={btn({
                      padding: "var(--sp-1) var(--sp-2)", borderRadius: 2, fontSize: "var(--fs-mono)",
                      background: openIn === i ? "color-mix(in srgb, var(--accent-structural) 10%, transparent)" : "transparent",
                      borderColor: openIn === i ? "var(--tk-accent)" : "var(--ink-20)",
                      color: openIn === i ? "var(--tk-accent)" : "var(--ink-60)",
                    })}>Input #{i}</button>
                ))}
              </div>
            ) : null}

            {(() => {
              const inp = tx.inputs[openIn] || tx.inputs[0];
              if (!inp) return <div className="mono dim" style={MONO_FS}>No inputs returned.</div>;
              const decoyInput = decoys.inputs?.find((d) => d.inputIdx === openIn);
              return (
                <div style={CARD_RAISED}>
                  <DKV k="key_image" v={inp.keyImage} tone="cyan" copy={inp.keyImage} />
                  <DKV k="value" v="HIDDEN (Pedersen commitment)" tone="dim" />
                  <DKV k="ring members" v={`${inp.ringMembers} · 1 real spender, ${Math.max(0, inp.ringMembers - 1)} decoys`} />
                  <DKV k="key_offsets" v={inp.keyOffsets.length ? inp.keyOffsets.join(", ") : "—"} mono />

                  <div style={{ marginTop: "var(--sp-3)" }}>
                    <div className="classic-hd" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--sp-2)", gap: "var(--sp-3)" }}>
                      <div className="kicker">Ring decoys · real on-chain ages</div>
                      {!wantDecoys ? (
                        <button type="button" className="mp-ctrl" onClick={() => setWantDecoys(true)} style={BTN_CTRL}>
                          ▶ Resolve ring ages (extra RPC)
                        </button>
                      ) : showDecoysPending ? (
                        <span className="mono dim" style={MONO_FS}>resolving…</span>
                      ) : null}
                    </div>

                    {decoys.status === "error" ? (
                      <div className="mono dim" style={MONO_FS}>decoy ages unavailable from the node</div>
                    ) : decoyInput && decoyInput.ring.length ? (
                      <div style={DECOY_GRID}>
                        {["#", "Block height", "Age (blocks)", "Age (days)", "Unlocked"].map((h) => (
                          <span key={h} className="kicker">{h}</span>
                        ))}
                        {decoyInput.ring.map((m) => (
                          <React.Fragment key={m.ringIdx}>
                            <span className="dim">{String(m.ringIdx).padStart(2, "0")}</span>
                            {m.blockHeight != null && onSelectBlock ? (
                              <button type="button" className="mp-ctrl" onClick={() => onSelectBlock(m.blockHeight!)} style={BTN_LINK}>
                                #{m.blockHeight.toLocaleString()}
                              </button>
                            ) : (
                              <span style={{ color: "var(--c-50)" }}>{m.blockHeight != null ? m.blockHeight.toLocaleString() : "—"}</span>
                            )}
                            <span className="dim">{m.ageBlocks != null ? m.ageBlocks.toLocaleString() : "—"}</span>
                            <span className="dim">{m.ageDays != null ? m.ageDays + "d" : "—"}</span>
                            <span className="dim">{m.unlocked ? "yes" : "no"}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    ) : wantDecoys && decoys.status === "ready" ? (
                      <div className="mono dim" style={MONO_FS}>no ring data for this input</div>
                    ) : (
                      <div className="mono dim" style={{ fontSize: "var(--fs-body)" }}>
                        Ring-member ages resolve each decoy's on-chain output to its block height (one batched /get_outs call).
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </Section>

      {/* Outputs */}
      <Section title={`Outputs · ${tx.outputs.length}`} kicker="Stealth addresses · one-time"
        right={<span>view tag · 1 byte · 256× scan</span>}>
        <div style={{ display: "grid", gap: "var(--sp-2)" }}>
          {tx.outputs.map((o, i) => (
            <div key={i} style={CARD_RAISED}>
              <div className="kicker" style={{ color: "var(--p-50)", marginBottom: "var(--sp-1)" }}>Output #{i}</div>
              <DKV k="stealth_address" v={o.stealthKey || "—"} tone="purple" copy={o.stealthKey || undefined} />
              <DKV k="view_tag" v={o.viewTag ? <><b style={{ color: "var(--tk-accent)" }}>0x{o.viewTag}</b> <span className="dim" style={{ marginLeft: "var(--sp-2)", fontSize: "var(--fs-mono)" }}>· 1 byte · scan acceleration</span></> : "—"} />
              <DKV
                k="value"
                v={tx.isCoinbase && tx.outputs.length === 1 && tx.minerReward != null
                  ? `${tx.minerReward.toFixed(7)} XMR (public miner reward)`
                  : tx.isCoinbase ? "PUBLIC (coinbase output)" : "HIDDEN (Pedersen commitment)"}
                tone={tx.isCoinbase ? "acc" : "dim"}
              />
            </div>
          ))}
          {!tx.outputs.length ? <div className="mono dim" style={MONO_FS}>No outputs returned.</div> : null}
        </div>
      </Section>

      {/* Proof system — real per-tx fields from the node, plus concept cards
          explaining the proof components (the node RPC does not break out
          per-proof byte sizes, so none are shown). */}
      <Section title="Proof system" kicker="On-chain components">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: "var(--sp-5)", marginBottom: "var(--sp-3)" }}>
          {([
            ["rct_type", tx.rctTypeLabel, "purple"],
            ["ring_size", tx.ringSize],
            ["tx_version", "v" + tx.version],
            ["inputs / outputs", tx.inputs.length + " / " + tx.outputs.length],
            ["size", tx.sizeBytes != null ? tx.sizeBytes.toLocaleString() + " B" : "—"],
            ["fee_rate", tx.feePerB != null ? tx.feePerB.toFixed(2) + " pcn/B" : "—"],
            ["view_tags", tx.outputs[0]?.viewTag ? "✓ present" : "—", tx.outputs[0]?.viewTag ? "acc" : "dim"],
          ] as [string, React.ReactNode, DKVProps["tone"]?][]).map(([k, v, tone]) => (
            <DKV key={k} k={k} v={v} tone={tone} />
          ))}
        </div>
        <div style={GRID_2}>
          {[
            ["CLSAG · ring signature", `Each of ${tx.inputs.length} input${tx.inputs.length === 1 ? "" : "s"} proves 1-of-${tx.ringSize} key ownership without revealing which — hiding the spender.`],
            ["Bulletproofs+ · range proof", `Proves all ${tx.outputs.length} output commitments are in range without revealing values. Logarithmic verification.`],
          ].map(([hd, copy]) => (
            <div key={hd} style={CARD_PLAIN}>
              <div className="kicker">{hd}</div>
              <p className="mono dim" style={{ margin: "var(--sp-2) 0 0", fontSize: "var(--fs-body)", lineHeight: 1.55 }}>{copy}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Block context (if mined) */}
      {!tx.inMempool && tx.blockHash ? (
        <Section
          title={tx.blockHeight != null ? `Block · #${tx.blockHeight.toLocaleString()}` : "Block"}
          kicker="Inclusion context"
          right={tx.blockHeight != null && onSelectBlock ? (
            <button type="button" className="mp-ctrl" onClick={() => onSelectBlock(tx.blockHeight!)} style={BTN_LINK}>
              Inspect block ↗
            </button>
          ) : undefined}
        >
          <DKV k="block_hash" v={tx.blockHash} tone="cyan" copy={tx.blockHash} />
          <DKV k="block age" v={fmtAge(tx.ageSeconds)} />
          <DKV k="unlock_time" v={tx.unlockTime === 0 ? "0 (spendable at 10 confs)" : String(tx.unlockTime)} />
        </Section>
      ) : (
        <Section title="Lock" kicker="Spendability">
          <DKV k="unlock_time" v={tx.unlockTime === 0 ? "0 (default)" : String(tx.unlockTime)} />
        </Section>
      )}

      <RawRpcSection kicker="monerod · get_transactions" payload={tx}
        call={`POST /get_transactions { "txs_hashes": ["${tx.id}"], "decode_as_json": true }`} />
    </div>
  );
}

/* ─── FULL BLOCK DETAIL ────────────────────────────────────────── */

const BLOCK_TX_RENDER_CAP = 50;

export function FullBlockDetail({ block, data, blockStatus, onBack, onPickTx, onSelectBlock }: {
  block: RealBlockView;
  data?: MoneroLive;
  blockStatus: "loading" | "ready" | "error";
  onBack?: () => void;
  onPickTx?: (id: string, blockHeight: number) => void;
  onSelectBlock?: (height: number) => void;
}) {
  const [showAllTxs, setShowAllTxs] = React.useState(false);
  React.useEffect(() => { setShowAllTxs(false); }, [block.height]);

  const tip = data ? chainTip(data) : 0;
  const hasPrevBlock = onSelectBlock && block.height > 0;
  const hasNextBlock = onSelectBlock && ((tip > 0 && block.height < tip) || block.confirmations > 1);

  const rows: { id: string; coinbase: boolean }[] = [
    ...(block.coinbaseTxHash ? [{ id: block.coinbaseTxHash, coinbase: true }] : []),
    ...block.txHashes.map((id) => ({ id, coinbase: false })),
  ];
  const shown = showAllTxs ? rows : rows.slice(0, BLOCK_TX_RENDER_CAP);
  const remaining = Math.max(0, rows.length - shown.length);

  return (
    <div style={WRAP_PAD}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--sp-2)", flexWrap: "wrap", marginBottom: "var(--sp-4)" }}>
        <div><BackBtn onBack={onBack} mb={false} /></div>
        <div style={{ display: "flex", gap: "var(--sp-2)", flexWrap: "wrap" }}>
          {[-1, 1].map((delta) => {
            const ok = delta < 0 ? hasPrevBlock : hasNextBlock;
            if (!ok) return null;
            const target = block.height + delta;
            const fmt = target.toLocaleString();
            return (
              <button key={delta} type="button" className="mp-ctrl" onClick={() => onSelectBlock!(target)}
                aria-label={`${delta < 0 ? "Previous" : "Next"} block ${fmt}`}
                style={BTN_CTRL}>
                {delta < 0 ? `← #${fmt}` : `#${fmt} →`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Header */}
      <div style={HEAD_GRID}>
        <div>
          <div className="kicker">Block</div>
          <h2 className="serif acc" style={{ margin: "var(--sp-1) 0 0", fontSize: 36, fontWeight: 400, lineHeight: 1, color: "var(--tk-accent)", textShadow: "var(--glow-1)" }}>#{block.height.toLocaleString()}</h2>
          <div className="mono" style={{ fontSize: "var(--fs-mono)", color: "var(--c-50)", wordBreak: "break-all", marginTop: "var(--sp-2)" }}>{block.hash}</div>
          <div className="mono dim" style={{ fontSize: "var(--fs-mono)", marginTop: "var(--sp-2)" }}>
            Mined by <b style={{ color: "var(--ink-100)" }}>{block.pool}</b> · {block.timestampIso} · {fmtAge(block.ageSeconds)} ago
          </div>
        </div>
        <span className="pill live"><span className="led pulse" />{block.confirmations} confirmation{block.confirmations === 1 ? "" : "s"}</span>
      </div>

      {/* KPI tiles */}
      <Section title="Block summary" kicker={<>At a glance <NodeProvenance source="node" bare phase={detailPhase(blockStatus)} /></>}>
        <div style={GRID_6}>
          {([
            ["Transactions", block.txCount, undefined, "acc"],
            ["Weight", (block.weightBytes / 1024).toFixed(1), "KB"],
            ["Fullness", block.fullnessPct != null ? block.fullnessPct + "%" : "—", block.weightLimit ? "vs " + (block.weightLimit / 1024).toFixed(0) + "KB limit" : "limit unreported"],
            ["Reward", block.reward != null ? block.reward.toFixed(4) : "—", "XMR"],
            ["Difficulty", (block.difficulty / 1e9).toFixed(2), "G"],
            /* null when the node reported no long-term weight: an em-dash, never "NaN" or a 0 (XMRIRISH-20261221-21 §3 item 11) */
            ["Long-term wt", typeof block.longTermWeight === "number" && Number.isFinite(block.longTermWeight) ? (block.longTermWeight / 1024).toFixed(1) : "—", "KB"],
          ] as [string, React.ReactNode, string?, "acc"?][]).map(([k, v, sub, tone]) => (
            <Stat key={k} k={k} v={v} sub={sub} tone={tone} />
          ))}
        </div>
      </Section>

      {/* Mining */}
      <Section title="Mining" kicker="RandomX · proof of work">
        <div style={GRID_2}>
          {([
            [
              ["pool", block.pool, "acc"],
              ["miner_tx_hash", block.minerTxHash, "cyan", block.minerTxHash],
              ["reward", block.reward != null ? block.reward.toFixed(7) + " XMR" : "—", "acc"],
            ],
            [
              ["difficulty", (block.difficulty / 1e9).toFixed(2) + "G"],
              ["nonce", block.nonce.toLocaleString()],
              ["hardfork", block.hardforkLabel, "acc"],
            ],
          ] as [string, string, DKVProps["tone"]?, string?][][]).map((col, ci) => (
            <div key={ci} style={CARD_PLAIN}>
              {col.map(([k, v, tone, copy]) => <DKV key={k} k={k} v={v} tone={tone} copy={copy} />)}
            </div>
          ))}
        </div>
      </Section>

      {/* Block header */}
      <Section title="Block header" kicker="Chain linkage">
        {([
          ["height", block.height.toLocaleString(), "acc"],
          ["hash", block.hash, "cyan", block.hash],
          ["prev_hash", hasPrevBlock ? <button type="button" className="mp-ctrl" onClick={() => onSelectBlock(block.height - 1)} style={BTN_LINK}>{block.prevHash}</button> : block.prevHash, "cyan", block.prevHash],
          ["major_version / minor_version", `${block.majorVersion} / ${block.minorVersion}`],
          ["timestamp", block.timestamp + " · " + block.timestampIso],
          ["weight", (block.weightBytes / 1024).toFixed(1) + " KB"],
        ] as [string, React.ReactNode, DKVProps["tone"]?, string?][]).map(([k, v, tone, copy]) => (
          <DKV key={k} k={k} v={v} tone={tone} copy={copy} />
        ))}
      </Section>

      {/* TX list — REAL coinbase + tx_hashes */}
      <Section title={`Transactions · ${block.txCount}`} kicker="Included in this block"
        right={<span>showing {shown.length}{remaining ? " · " + remaining + " more" : ""}</span>}>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--sp-1)" }}>
          {shown.map((row, i) => (
            <button key={row.id + i} type="button" className="mp-ctrl" onClick={() => onPickTx?.(row.id, block.height)}
              style={btn({
                borderColor: row.coinbase ? "var(--tk-accent)" : "var(--ink-10)", textAlign: "left",
                display: "grid", gridTemplateColumns: "64px 1fr auto", gap: "var(--sp-3)", alignItems: "center",
                padding: "var(--sp-2) var(--sp-3)", color: "var(--ink-100)", fontSize: "var(--fs-mono)",
                transition: "background var(--d-2) var(--e-standard)",
              })}
              onMouseEnter={(e) => e.currentTarget.style.background = "color-mix(in srgb, var(--accent-structural) 5%, transparent)"}
              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
              <span className={row.coinbase ? "acc" : "dim"} style={{ fontSize: "var(--fs-label)" }}>{row.coinbase ? "COINBASE" : String(i).padStart(2, "0")}</span>
              <span style={{ color: "var(--c-50)", wordBreak: "break-all" }}>{row.id}</span>
              <span className="dim">↗</span>
            </button>
          ))}
          {rows.length > BLOCK_TX_RENDER_CAP ? (
            <button type="button" className="mp-ctrl" onClick={() => setShowAllTxs((v) => !v)} style={BTN_CTRL}>
              {showAllTxs ? `Show first ${BLOCK_TX_RENDER_CAP} transactions` : `Show all ${rows.length} transactions (+${remaining} more)`}
            </button>
          ) : null}
        </div>
      </Section>

      <RawRpcSection kicker="monerod · get_block" payload={block}
        call={`POST /get_block { "height": ${block.height} }`} />
    </div>
  );
}
