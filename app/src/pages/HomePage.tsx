/**
 * pages/HomePage.tsx — Main Home. v6.1.8 rewrite: rotating hero (7 real,
 * sourced passages — see pages/home/passages.ts), a 5-figure live strip, six
 * section cards derived from nav/ia.ts, and a re-sourced thesis block.
 *
 * EAGER — this is the LCP route (App.tsx's own comment). Import nothing heavy
 * at module scope; everything below is already reached by the eager chrome
 * chain (NavTop → nav/ia.ts, ArtBackground → useAnimationClock.ts/prng.ts/
 * useReducedMotion.ts), so this file adds marginal export bodies, not new
 * modules.
 *
 * The hero's right column reserves `#hm-orb` — an EMPTY box. It is not
 * decorative dead space: another surface owns a viewport-fixed canvas that
 * measures this box's rect and lerps into it across the cold-boot Enter
 * handoff. `aspect-ratio: 1/1` reserves the space before that lazy chunk
 * arrives, so removing the box (not just leaving it empty) breaks that
 * handoff's landing target.
 */

import * as React from "react";
import { Link } from "react-router-dom";
import { PageShell } from "@/layout/PageShell";
import { useMoneroLive } from "@/data/DataContext";
import { assertNever, CHAIN_MARKET_CHROME_KEYS, hasData } from "@/data/feed-status";
import { CHROME_LABEL, chromeDetail, useChromeState } from "@/design/useOnline";
import { Card, Crumbs, Pill, Stat, NodeProvenance } from "@/design/primitives";
import { R } from "../../scripts/routes.mjs";
import { PASSAGES } from "./home/passages";
import { HOME_SECTIONS } from "./home/sections";
import { useHeroRotation } from "./home/useHeroRotation";

/* ── module-level style constants — hoisted so the render loop below
 *    allocates nothing new per row. Per-card COLOR is the one property that
 *    must vary per item; everything else here is shared. ── */

const HERO_GRID_STYLE: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0,1.15fr) minmax(0,0.85fr)",
  gap: 32,
  alignItems: "start",
};
const HERO_LEFT_STYLE: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 16, paddingTop: 18, minWidth: 0 };
/** Empty, reserved — see the file header. Rendered by this file; filled by another. */
const ORB_BOX_STYLE: React.CSSProperties = { position: "relative", width: "100%", aspectRatio: "1 / 1", maxHeight: "52vh" };

/* The kicker is the ONE element above the reserved rotator, so anything that
 * changes its height moves the entire hero — and its text changes when the feed
 * lands. It shipped as `LIVE · MONERO NETWORK · BLOCK 3,700,124`, which needs
 * 327px to set on one line where 390px leaves 334px: seven pixels of margin,
 * decided by font metrics. This box fits locally and wrapped on CI, and one
 * extra line pushed the rotator, the CTA row and the live strip down 14px for
 * CLS 0.0158 against a 0.005 ceiling.
 *
 * Two changes, and the first is the one that matters:
 *   · the block height is GONE from this string. It is a live figure whose
 *     DIGIT COUNT GROWS OVER TIME, so any margin here is a countdown — and it
 *     is already rendered by the `Height` stat 30 lines below, which unlike
 *     this label carries a provenance badge. Removing it deletes a duplicate,
 *     provenance-less figure; it does not remove information from the page.
 *   · nowrap pins the height at one line whatever the string becomes, so a
 *     future edit reintroduces an ellipsis rather than a layout shift. With no
 *     number left in the label there is nothing here that can truncate. */
const KICKER_STYLE: React.CSSProperties = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };

const ROTATOR_STYLE: React.CSSProperties = { display: "flex", flexDirection: "column" };
/* Zero layout shift across all seven passages, by construction: these two
 * reserves are sized to the longest of the seven finalised strings plus
 * margin, not fitted to any one of them. Verified structurally here; the
 * 0px claim itself is measured by verify-hero.mjs's browser sibling, not by
 * this file — see the return notes. */
const HEADLINE_BOX_STYLE: React.CSSProperties = {
  margin: 0, minHeight: "5.4em", display: "flex", flexDirection: "column", justifyContent: "flex-end",
  fontFamily: "var(--f-serif)", fontSize: "clamp(28px, 3.6vw, 52px)", lineHeight: 1.08, fontWeight: 400,
  letterSpacing: "-0.01em", color: "var(--ink-80)",
};
const LEDE_STYLE: React.CSSProperties = {
  margin: "10px 0 0", minHeight: "5.2em", maxWidth: "56ch", fontSize: "var(--fs-body)", lineHeight: 1.65, color: "var(--ink-60)",
};
const MONO_LBL: React.CSSProperties = { fontFamily: "var(--f-mono)", fontSize: "var(--fs-label)" };
const ATTR_ROW_STYLE: React.CSSProperties = { display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", margin: "10px 0 0" };
const ATTR_WHO_STYLE: React.CSSProperties = { ...MONO_LBL, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--tk-accent)" };
const ATTR_META_STYLE: React.CSSProperties = { ...MONO_LBL, color: "var(--ink-40)" };
const ATTR_LINK_STYLE: React.CSSProperties = { ...MONO_LBL, color: "var(--ink-60)", textDecoration: "none", borderBottom: "1px solid var(--rule)" };

const DOTS_ROW_STYLE: React.CSSProperties = { display: "flex", alignItems: "center", gap: 6, marginTop: 14 };
const DOT_STYLE: React.CSSProperties = { position: "relative", width: 26, height: 3, borderRadius: 2, background: "var(--ink-10)", border: 0, padding: 0, cursor: "pointer", overflow: "hidden" };
const DOT_FILL_STYLE: React.CSSProperties = { position: "absolute", inset: 0, background: "var(--tk-accent)", transformOrigin: "left", transition: "transform 150ms linear" };
const DOT_STATUS_STYLE: React.CSSProperties = { ...MONO_LBL, color: "var(--ink-40)", marginLeft: 4 };

const CTA_ROW_STYLE: React.CSSProperties = { display: "flex", gap: 10, marginTop: 8, alignItems: "center", flexWrap: "wrap" };
const LINK_RESET: React.CSSProperties = { textDecoration: "none" };
const LEARN_CTA_STYLE: React.CSSProperties = { textDecoration: "none", borderColor: "var(--p-50)", color: "var(--p-50)", boxShadow: "var(--glow-p)" };

const STRIP_GRID_STYLE: React.CSSProperties = { ["--kpi-cols" as unknown as string]: 5, gap: 8, marginTop: 20 };
const PROV_ROW_STYLE: React.CSSProperties = { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 12 };
const PROV_NOTE_STYLE: React.CSSProperties = { fontSize: "var(--fs-label)", color: "var(--ink-20)", marginLeft: 4 };

const CARDS_GRID_STYLE: React.CSSProperties = { ["--kpi-cols" as unknown as string]: 3, gap: 12 };
const CARD_HEAD_STYLE: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 };
const CARD_TITLE_STYLE: React.CSSProperties = { ...MONO_LBL, letterSpacing: "0.18em", textTransform: "uppercase" };
const CARD_META_STYLE = ATTR_META_STYLE;
const CARD_BODY_STYLE: React.CSSProperties = { margin: "8px 0 0", fontFamily: "var(--f-mono)", fontSize: "var(--fs-body)", lineHeight: 1.55, color: "var(--ink-60)" };
const CARD_CTA_STYLE: React.CSSProperties = { display: "block", marginTop: 12, ...MONO_LBL, color: "var(--ink-40)" };
const CARD_LINK_STYLE: React.CSSProperties = { textDecoration: "none", color: "inherit", display: "block" };

const THESIS_CARD_STYLE: React.CSSProperties = {
  padding: 28, textAlign: "center",
  background: "color-mix(in srgb, var(--tk-accent) 4%, transparent)",
  borderColor: "color-mix(in srgb, var(--tk-accent) 25%, transparent)",
};
const THESIS_QUOTE_STYLE: React.CSSProperties = { fontFamily: "var(--f-serif)", fontSize: 25, lineHeight: 1.42, color: "var(--ink-100)", margin: "0 auto", maxWidth: "52ch" };
const THESIS_CITE_STYLE: React.CSSProperties = { ...MONO_LBL, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--tk-accent)", marginTop: 16, display: "block" };

export function HomePage() {
  const data = useMoneroLive();
  const chromeState = useChromeState(data.status, CHAIN_MARKET_CHROME_KEYS);
  const rotation = useHeroRotation(PASSAGES.length);
  const passage = PASSAGES[rotation.index];
  const topBlock = data.blocks[0];

  const netOk = hasData(data.status.network);
  const mktOk = hasData(data.status.market);
  const fade: React.CSSProperties = { opacity: rotation.fading ? 0 : 1, transition: rotation.reduced ? "none" : "opacity 300ms var(--e-standard)" };

  return (
    <PageShell width="wide" className="home-hero" bg={{ intensity: "busy" }}>

      <Crumbs path={R.HOME} status="Network nominal" />

      {/* Hero */}
      <section style={HERO_GRID_STYLE}>
        <div style={HERO_LEFT_STYLE}>
          <div className="kicker" style={KICKER_STYLE}>
            {netOk ? "LIVE · MONERO NETWORK" : "MONERO NETWORK"}
          </div>

          <div
            style={ROTATOR_STYLE}
            onPointerEnter={rotation.handlers.onPointerEnter}
            onPointerLeave={rotation.handlers.onPointerLeave}
            onFocus={rotation.handlers.onFocus}
            onBlur={rotation.handlers.onBlur}
          >
            <h1 id="page-title" className="serif" style={{ ...HEADLINE_BOX_STYLE, ...fade }}>
              {passage.lines.map((line, i) => (
                <span key={i}>{line}{i < passage.lines.length - 1 ? " " : ""}</span>
              ))}
            </h1>
            <p className="mono" style={{ ...LEDE_STYLE, ...fade }}>
              {passage.lede}
            </p>
            <div style={{ ...ATTR_ROW_STYLE, ...fade }}>
              <span style={ATTR_WHO_STYLE}>{passage.who}</span>
              <span style={ATTR_META_STYLE}>{passage.meta}</span>
              <Link to={passage.href} style={ATTR_LINK_STYLE}>{passage.where} →</Link>
            </div>
            <div style={DOTS_ROW_STYLE}>
              {PASSAGES.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  style={DOT_STYLE}
                  aria-label={`Passage ${i + 1} of ${PASSAGES.length}: ${p.who}`}
                  aria-current={i === rotation.index ? "true" : undefined}
                  onClick={() => rotation.goTo(i)}
                >
                  <span style={{ ...DOT_FILL_STYLE, transform: `scaleX(${i === rotation.index ? rotation.dwellFrac : 0})` }} />
                </button>
              ))}
              <span style={DOT_STATUS_STYLE}>
                {rotation.reduced
                  ? "auto-advance off (reduced motion)"
                  : rotation.paused
                    ? "paused"
                    : `${rotation.index + 1} / ${PASSAGES.length}`}
              </span>
            </div>
          </div>

          <div style={CTA_ROW_STYLE}>
            <Link to={R.LIVE_MEMPOOL} className="proto-btn" style={LINK_RESET}>Open the mempool →</Link>
            <Link to={R.LEARN} className="proto-btn" style={LEARN_CTA_STYLE}>Learn the protocols</Link>
          </div>

          <div className="kpi-grid" style={STRIP_GRID_STYLE}>
            <Stat k="Height" v={netOk ? data.height.toLocaleString() : "—"} tone="acc" />
            <Stat k="Hashrate" v={netOk ? `${(data.hashrate / 1e9).toFixed(2)} GH/s` : "—"} />
            <Stat k="Mempool" v={hasData(data.status.mempool) ? `${data.mempool.length} tx` : "—"} />
            <Stat k="Block Δ" v={hasData(data.status.blocks) && topBlock ? `${Math.round(topBlock.age)}s` : "—"} />
            <Stat
              k="XMR / USD"
              v={mktOk ? `$${data.price.toFixed(2)}` : "—"}
              tone={mktOk && data.change24h >= 0 ? "g" : undefined}
              sub={mktOk ? `${data.change24h >= 0 ? "▲" : "▼"} ${Math.abs(data.change24h).toFixed(2)}%` : undefined}
            />
          </div>

          <div style={PROV_ROW_STYLE}>
            {chromeState === "live" ? (
              <Pill tone="live" dot>SYNCED</Pill>
            ) : (
              <Pill
                tone={chromeState === "error" || chromeState === "stale" ? "warn" : chromeState === "offline" || chromeState === "loading" ? undefined : assertNever(chromeState, "HomePage pill")}
                dot={chromeState !== "loading"}
                title={chromeDetail(chromeState, data.status, CHAIN_MARKET_CHROME_KEYS) ?? undefined}
              >
                {CHROME_LABEL[chromeState]}
              </Pill>
            )}
            {/* Two badges, not three: this strip never reads the public node
                CENSUS (`NETWORK` — that is the orb's data), only this site's
                own node cascade and CoinGecko. */}
            <NodeProvenance source="node" keys={["network", "mempool", "blocks"]} status={data.status} />
            <NodeProvenance source="coingecko" keys={["market"]} status={data.status} />
            <span className="mono" style={PROV_NOTE_STYLE}>every figure carries where it came from</span>
          </div>
        </div>

        <div id="hm-orb" className="hm-orb" style={ORB_BOX_STYLE} aria-hidden="true" />
      </section>

      {/* Six section cards — one per nav/ia.ts section, counts derived there */}
      <section>
        <div className="kicker" style={{ marginBottom: 12 }}>The site · 6 sections</div>
        <div className="kpi-grid" style={CARDS_GRID_STYLE}>
          {HOME_SECTIONS.map((s) => (
            <Link key={s.to} to={s.to} style={CARD_LINK_STYLE}>
              <Card style={{ padding: 14, height: "100%" }}>
                <div style={CARD_HEAD_STYLE}>
                  <span style={{ ...CARD_TITLE_STYLE, color: s.color }}>{s.title}</span>
                  <span style={CARD_META_STYLE}>{s.meta}</span>
                </div>
                <p style={CARD_BODY_STYLE}>{s.body}</p>
                <span style={CARD_CTA_STYLE}>{s.cta} →</span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Thesis — re-sourced from the site's own bottom-line, honestly attributed */}
      <section>
        <Card style={THESIS_CARD_STYLE}>
          <p className="serif" style={THESIS_QUOTE_STYLE}>
            The surveillance state sees everything. Monero is the one thing they cannot see. That is not a bug — that is the entire point.
          </p>
          <Link to={`${R.MONERO}/bottomline`} style={THESIS_CITE_STYLE}>The bottom line · xmr.irish</Link>
        </Card>
      </section>
    </PageShell>
  );
}
