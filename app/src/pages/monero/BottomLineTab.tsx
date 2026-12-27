/**
 * pages/monero/BottomLineTab.tsx — Monero investment thesis: the great divergence,
 * the failed-tracing evidence record, the cryptographic architecture, the delisting paradox.
 * Ported from five01 bottom-line.jsx → MoneroBottomLine. Editorial content — verify figures before publishing.
 */

import * as React from "react";
import { PageHeader } from "@/layout/PageShell";
import { Card } from "@/design/primitives";
import { EduChapter } from "@/pages/_education/EduAtoms";
import type { MoneroTabProps } from "./tabs";

/* ── shared atoms (prefixed Btm) ────────────────────────────── */
function BtmStat({ v, k, tone }: { v: React.ReactNode; k: React.ReactNode; tone?: string }) {
  return (
    <div style={{ border: "1px solid var(--rule)", borderRadius: 3, padding: "18px 16px", background: "color-mix(in srgb, var(--surface-sunk) 30%, transparent)" }}>
      <div className="mono" style={{ fontSize: 34, fontWeight: 500, lineHeight: 1, color: tone || "var(--tk-accent)", textShadow: "var(--glow-1)" }}>{v}</div>
      <div className="mono dim" style={{ fontSize: "var(--fs-label)", marginTop: 8, letterSpacing: "0.04em" }}>{k}</div>
    </div>
  );
}

/* ── BTC ↔ XMR divergence table ─────────────────────────────── */
function BtmDivergence() {
  const ROWS: [string, string, boolean, string, boolean][] = [
    ["Transparent blockchain", "All transactions visible", true, "All transactions encrypted", false],
    ["Surveillance-sharing agreements", "Possible — Chainalysis works", true, "Impossible — cryptography prevents", false],
    ["Blockchain intelligence tools", "Effective", true, "Ineffective — probabilistic only", false],
    ["AML / CFT compliance", "Can meet requirements", true, "Cannot comply — by design", false],
    ["Source-of-funds documentation", "Traceable on-chain", true, "Untraceable — ring signatures", false],
    ["Institutional custody", "Fidelity, Coinbase, etc.", true, "None — compliance impossible", false],
    ["ETF approval", "Approved January 2024", true, "Structurally impossible", false],
    ["Regulatory classification", "“Commodity” — CFTC", true, "“Privacy coin” — restricted", false],
    ["Financial privacy", "None — public ledger", false, "Complete — mathematical guarantee", true],
  ];
  const cell = (text: React.ReactNode, yes: boolean, accent: boolean) => (
    <div className="mono" style={{ padding: "11px 14px", fontSize: "var(--fs-mono)", lineHeight: 1.45, color: yes ? "var(--ink-100)" : "var(--ink-60)", display: "flex", gap: 8, alignItems: "baseline" }}>
      <span style={{ color: yes ? "var(--g-50)" : "var(--r-50)", fontWeight: 600 }}>{yes ? "✓" : "✗"}</span>
      <span style={accent ? { color: "var(--tk-accent)" } : undefined}>{text}</span>
    </div>
  );
  return (
    <div className="table-scroll" style={{ border: "1px solid var(--rule)", borderRadius: 3, overflow: "hidden" }}>
      <div className="keep-cols" style={{ display: "grid", gridTemplateColumns: "1.1fr 1.3fr 1.3fr", background: "color-mix(in srgb, var(--accent-structural) 5%, transparent)", borderBottom: "1px solid var(--rule)" }}>
        <div className="kicker" style={{ padding: "12px 14px" }}>TradFi requirement</div>
        <div className="kicker" style={{ padding: "12px 14px", color: "var(--c-50)" }}>Bitcoin</div>
        <div className="kicker" style={{ padding: "12px 14px", color: "var(--tk-accent)" }}>Monero</div>
      </div>
      {ROWS.map((r, i) => (
        <div key={i} className="keep-cols" style={{ display: "grid", gridTemplateColumns: "1.1fr 1.3fr 1.3fr", borderBottom: i < ROWS.length - 1 ? "1px solid var(--rule)" : "none", background: i === ROWS.length - 1 ? "color-mix(in srgb, var(--accent-structural) 4%, transparent)" : "transparent" }}>
          <div className="mono" style={{ padding: "11px 14px", fontSize: "var(--fs-label)", color: "var(--ink-60)", letterSpacing: "0.04em", textTransform: "uppercase", alignSelf: "center" }}>{r[0]}</div>
          {cell(r[1], r[2], false)}
          {cell(r[3], r[4], r[4])}
        </div>
      ))}
    </div>
  );
}

/* ── evidence: failed tracing attempts ──────────────────────── */
function BtmEvidenceCard({ amount, who, when, outcome, otone, children }: {
  amount: React.ReactNode; who: React.ReactNode; when: React.ReactNode;
  outcome: React.ReactNode; otone: string; children: React.ReactNode;
}) {
  return (
    <Card style={{ padding: 22, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "4px 8px", flexWrap: "wrap" }}>
        <div className="mono" style={{ fontSize: 30, fontWeight: 500, color: "var(--tk-accent)", textShadow: "var(--glow-1)", lineHeight: 1 }}>{amount}</div>
        <div className="mono dim" style={{ fontSize: "var(--fs-mono)", textAlign: "right" }}>{who}<br />{when}</div>
      </div>
      <p className="mono dim" style={{ margin: 0, fontSize: "var(--fs-body)", lineHeight: 1.68 }}>{children}</p>
      <div className="mono" style={{ fontSize: "var(--fs-label)", letterSpacing: "0.1em", textTransform: "uppercase", color: otone, border: "1px solid " + otone, borderRadius: 2, padding: "5px 10px", alignSelf: "flex-start" }}>{outcome}</div>
    </Card>
  );
}

/* ── cryptographic architecture grid ────────────────────────── */
function BtmArchGrid() {
  const PRIMS: [string, string, string, string][] = [
    ["Ring signatures", "Sender", "Every transaction is signed by a ring of 16 possible signers. Determining which one actually signed is computationally infeasible.", "var(--tk-accent)"],
    ["Stealth addresses", "Receiver", "Each transaction creates a one-time address. Even the same recipient never repeats — unlinkable by design.", "var(--p-50)"],
    ["RingCT", "Amount", "Pedersen commitments and range proofs hide amounts while proving no coins were created from nothing.", "var(--g-50)"],
    ["Bulletproofs+", "Efficiency", "Zero-knowledge proofs that cut transaction size ~80%+ with no trusted setup. Privacy made cheap.", "var(--c-50)"],
    ["RandomX", "Decentralization", "CPU-optimized, ASIC-resistant proof-of-work. “One CPU, one vote” — as Satoshi intended.", "var(--y-50)"],
    ["Dandelion++", "Network", "Probabilistic stem routing obscures the broadcaster's IP, defeating network-level deanonymization.", "var(--ink-80)"],
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
      {PRIMS.map((p, i) => (
        <Card key={i} style={{ padding: 18 }}>
          <div className="kicker" style={{ color: p[3] }}>Protects · {p[1]}</div>
          <div className="serif" style={{ fontSize: 20, fontWeight: 500, color: "var(--ink-100)", margin: "6px 0" }}>{p[0]}</div>
          <p className="mono dim" style={{ margin: 0, fontSize: "var(--fs-body)", lineHeight: 1.6 }}>{p[2]}</p>
        </Card>
      ))}
    </div>
  );
}

/* ── delisting paradox ──────────────────────────────────────── */
function BtmDelistings() {
  const D: [string, string, string, string][] = [
    ["Binance", "Feb 20, 2024", "The world's largest exchange delists XMR globally. Price recovers and surges past pre-delisting levels.", "var(--r-50)"],
    ["Kraken (EEA)", "Oct 31, 2024", "All XMR trading halted for EEA users; balances force-converted to BTC. Earlier delistings in Ireland & Belgium.", "var(--r-50)"],
    ["OKX", "Jan 2024", "Removes all privacy-coin trading pairs, citing new compliance guidelines.", "var(--r-50)"],
    ["Dubai VARA", "Jan 12, 2025", "Bans trading and custody of privacy tokens. Monero hits an all-time high the next day.", "var(--y-50)"],
    ["EU MiCA / AMLR", "Effective 2027", "Will prohibit service providers from offering privacy coins. Self-custody and P2P remain accessible.", "var(--y-50)"],
    ["Haveno DEX", "2024 – 2025", "A Monero-first decentralized exchange enters production. When CEXes delist, DEXs emerge.", "var(--g-50)"],
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
      {D.map((d, i) => (
        <div key={i} style={{ border: "1px solid var(--rule)", borderLeft: "2px solid " + d[3], borderRadius: 2, padding: "14px 16px", background: "color-mix(in srgb, var(--surface-raised) 60%, transparent)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <span className="serif" style={{ fontSize: 17, color: "var(--ink-100)", fontWeight: 500 }}>{d[0]}</span>
            <span className="mono dim2" style={{ fontSize: "var(--fs-mono)" }}>{d[1]}</span>
          </div>
          <p className="mono dim" style={{ margin: "8px 0 0", fontSize: "var(--fs-body)", lineHeight: 1.55 }}>{d[2]}</p>
        </div>
      ))}
    </div>
  );
}

/* ══ BOTTOM LINE TAB ════════════════════════════════════════ */
export function BottomLineTab({ data }: MoneroTabProps) {
  void data; // data not needed by this static editorial tab; satisfies the shared props contract
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
      <PageHeader kicker="The investment thesis"
        title='The <em style="color:var(--tk-accent);text-shadow:var(--glow-1);font-style:normal">Bottom Line</em>'
        sub="A record of government attempts to break Monero, the billions spent in failure, and the structural case for private money in an age of total surveillance." />

      <section className="kpi-grid" style={{ ["--kpi-cols" as any]: 4, gap: 10 }}>
        <BtmStat v="$625K+" k="IRS bounty (2020)" />
        <BtmStat v="0" k="Successful traces" tone="var(--g-50)" />
        <BtmStat v="73" k="Exchange delistings (2025)" tone="var(--y-50)" />
        <BtmStat v="+195%" k="Price growth YoY" tone="var(--g-50)" />
      </section>

      <Card style={{ padding: 26 }}>
        <div className="kicker">The thesis · what Monero represents</div>
        <p className="serif" style={{ fontSize: 23, lineHeight: 1.45, color: "var(--ink-100)", margin: "12px 0 14px" }}>
          In a world where every transaction is tracked and every human reduced to a data point, Monero is the only mathematical guarantee of financial privacy on Earth.
        </p>
        <p className="mono dim" style={{ fontSize: "var(--fs-body)", lineHeight: 1.72, margin: 0 }}>
          Those in power see your bank accounts, your card purchases, your Bitcoin transactions on a permanent public ledger. With Monero they see nothing. Ring signatures hide the sender, stealth addresses hide the receiver, RingCT hides the amount. Not private by policy — private by mathematics. This is why the IRS offered $625,000 to crack it (they failed), why Chainalysis won a $22M contract to trace it (their own leaked training admits they cannot), and why 73 exchanges delisted it in 2025. And yet XMR rose 195% — because demand for privacy is not a crime. It is a human right.
        </p>
      </Card>

      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <EduChapter n="I" kicker="The great divergence" title="Two paths: TradFi integration vs financial sovereignty"
          sub="Bitcoin chose transparency and regulatory compliance — gaining Wall Street, surrendering privacy. Monero chose cryptographic privacy — ensuring sovereignty, accepting institutional exclusion. Both were deliberate." />
        <BtmDivergence />
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <EduChapter n="II" kicker="The record" title="Government bounties & failed attempts"
          sub="A documented history of state-sponsored efforts to break Monero's privacy — and their consistent failure to produce a working trace." />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12 }}>
          <BtmEvidenceCard amount="$625,000" who="IRS Criminal Investigation" when="September 2020" outcome="Stagnant — unfilled" otone="var(--y-50)">
            A public bounty for Monero-tracing tools. 22 companies applied; Chainalysis and Integra FEC were selected and given 8 months. The deadline passed. No deterministic tracing tool was ever delivered. CipherTrace's CEO admitted tracing Monero is "more of a probabilistic game."
          </BtmEvidenceCard>
          <BtmEvidenceCard amount="$22,000,000" who="IRS → Chainalysis" when="2021 – present" outcome="Failure — no break" otone="var(--r-50)">
            When the bounty failed, the government escalated. A leaked 2024 IRS training video confirmed investigators rely on exchange KYC data, IP correlation, and user mistakes — never a cryptographic break. They can only trace Monero when the user errs, never when the protocol holds.
          </BtmEvidenceCard>
          <BtmEvidenceCard amount="CipherTrace" who="DHS contract" when="August 2020" otone="var(--y-50)" outcome="Claims disputed">
            CipherTrace claimed the "world's first Monero-tracing toolkit." In reality it lacked wallet identification and exchange attribution. Researchers noted nothing in it exceeded capabilities Monero developers had already mitigated.
          </BtmEvidenceCard>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <EduChapter n="III" kicker="The architecture" title="Why it cannot be traced"
          sub="The mathematical foundations that make Monero impervious to surveillance — not by policy, but by the laws of cryptography." />
        <BtmArchGrid />
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <EduChapter n="IV" kicker="The delisting paradox" title="Every ban proves it works"
          sub="The more Monero is prohibited, the higher its value rises. If it could be traced, regulators would keep it on exchanges as a honeypot. They delist it because they cannot see inside." />
        <BtmDelistings />
      </section>

      <Card style={{ padding: 28, textAlign: "center", background: "color-mix(in srgb, var(--accent-structural) 4%, transparent)", borderColor: "color-mix(in srgb, var(--accent-structural) 25%, transparent)" }}>
        <p className="serif" style={{ fontSize: 25, lineHeight: 1.42, color: "var(--ink-100)", margin: "0 auto", maxWidth: "52ch" }}>
          The surveillance state sees everything. Monero is the one thing they cannot see. That is not a bug — that is the entire point.
        </p>
        <div className="mono" style={{ fontSize: "var(--fs-label)", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--tk-accent)", marginTop: 16 }}>"Privacy is not a crime. It is a right." — the Monero community</div>
      </Card>
    </div>
  );
}
