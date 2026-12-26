/**
 * pages/monero/OutlookTab.tsx — Monero 2027+ forward outlook: the demand thesis,
 * the upcoming-upgrades timeline, and the final BTC/XMR accounting.
 * Ported from five01 bottom-line.jsx → MoneroOutlook. Editorial content — verify figures before publishing.
 * What it says of the upgrade is not: those entries are of the facts of the Updates page, under which it stands.
 */

import { Card } from "@/design/primitives";
import { EduChapter, EduMilestone } from "@/pages/_education/EduAtoms";
import { Named } from "@/updates/Named";
import { nameOf } from "@/updates/Under";
import { useFacts } from "@/updates/useFacts";

/* ══ 2027+ OUTLOOK TAB ══════════════════════════════════════ */
export function OutlookTab() {
  const { protocols } = useFacts();
  const protocol = (id: string, tone: string) =>
    protocols
      .filter((p) => p.id === id)
      .map((p) => (
        <EduMilestone key={id} date={<span className="u-when">{p.when}</span>} title={nameOf(id)} tone={tone}>
          <Named>{`${p.line} ${p.now}`}</Named>
        </EduMilestone>
      ));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
      <div>
        <div className="kicker">2026 – 2030 · forward outlook</div>
        <h2 className="serif" style={{ margin: "4px 0 0", fontSize: "var(--fs-h2)", fontWeight: 400, color: "var(--ink-100)" }}>
          The road <em style={{ color: "var(--p-50)", textShadow: "var(--glow-soft-p)", fontStyle: "normal" }}>ahead</em>.
        </h2>
        <p className="mono dim" style={{ margin: "6px 0 0", fontSize: "var(--fs-body)" }}>
          Where the two monetary paths go next — surveillance frameworks tightening on one side, Monero&apos;s developers at work on its privacy on the other.
        </p>
      </div>

      <Card style={{ padding: 26 }}>
        <div className="kicker">The demand thesis</div>
        <p className="serif" style={{ fontSize: 22, lineHeight: 1.45, color: "var(--ink-100)", margin: "12px 0 14px" }}>
          Privacy demand is structural, not speculative.
        </p>
        <p className="mono dim" style={{ fontSize: "var(--fs-body)", lineHeight: 1.72, margin: 0 }}>
          In 2025, dozens of jurisdictions implemented stricter compliance frameworks targeting privacy coins — and yet Monero's price rose 195%, its network processed 15,000–25,000 daily transactions, and its community grew. Every new surveillance framework (DAC8, CLARITY, GENIUS, AMLR) expands the addressable market for private money. Supply tightened by delistings + persistent demand moving P2P = structural price support.
        </p>
      </Card>

      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <EduChapter n="2027+" kicker="Upcoming" title="What's coming"
          sub="Hard forks, regulatory deadlines, and the upgrades that define the next era of private money." />
        <div>
          <EduMilestone date="July 2027 (expected)" title="EU AMLR Full Enforcement" tone="var(--y-50)">
            The EU Anti-Money-Laundering Regulation becomes fully effective. CASPs are prohibited from offering privacy coins — but self-custody wallets and peer-to-peer trading remain accessible. The rules target service providers, not the technology.
          </EduMilestone>
          {protocol("fcmp", "var(--tk-accent)")}
          <EduMilestone date="April 2028 (expected)" title="Fifth Bitcoin Halving" tone="var(--c-50)">
            Block ~1,050,000. The reward drops from 3.125 to 1.5625 BTC; daily supply falls to ~225 BTC. By then 97%+ of all Bitcoin will have been mined.
          </EduMilestone>
          {protocol("seraphis", "var(--p-50)")}
          {protocol("jamtis", "var(--p-50)")}
        </div>
      </section>

      <Card style={{ padding: 26 }}>
        <div className="kicker">The final accounting</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 14 }}>
          <div>
            <div className="serif" style={{ fontSize: 20, color: "var(--c-50)", marginBottom: 6 }}>Bitcoin chose traceability</div>
            <p className="mono dim" style={{ fontSize: "var(--fs-body)", lineHeight: 1.65, margin: 0 }}>Gained Wall Street, ETFs, corporate treasuries, Strategic Reserve status, and a $2T+ market cap — by becoming fully auditable.</p>
          </div>
          <div>
            <div className="serif" style={{ fontSize: 20, color: "var(--tk-accent)", marginBottom: 6 }}>Monero chose privacy</div>
            <p className="mono dim" style={{ fontSize: "var(--fs-body)", lineHeight: 1.65, margin: 0 }}>Gained the mathematical guarantee that no government, corporation, or surveillance state can see your transactions — by accepting institutional exclusion.</p>
          </div>
        </div>
        <p className="serif" style={{ fontSize: 18, color: "var(--ink-100)", marginTop: 18, marginBottom: 0 }}>The world needs both. Bitcoin for when you want Wall Street's blessing. Monero for when you want freedom.</p>
      </Card>
    </div>
  );
}
