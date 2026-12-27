/**
 * Markets: the price as five ranges of mountains, and below it thirty days of candles, the price in
 * bitcoin, the other coins, the exchanges, and the ways without one.
 * Ported from #p-markets in docs/v7-mockups/pages/src/live. Every price comes from the feed; what
 * stands fixed is in facts.ts, each with its day and its source.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { freshAt, hasData } from "@/data/feed-status";
import { useMarketHistory } from "@/data/useMarketHistory";
import { useTickers } from "@/data/useTickers";
import { useUrlState } from "@/routes/useUrlState";
import { Pin, Stage, useStage, type Place, type View } from "@/stage";
import { dmy } from "@/stage/draw";
import { Candles, InBitcoin, Jars, Side, came, venues, type Venue } from "./drawings";
import { CLOSED, DOORS, HISTORY, PLACES, READ_ON } from "./facts";
import { READ } from "./price/line";
import { STRETCHES, answers, type Answers, type Range } from "./price/reading";
import type { Reading } from "./scene";
import { NONE, big, day, isToday, month, nth, pct, plain, usd, way, yearsSince } from "./price/say";
import { onStill } from "./price/still";

import.meta.glob("./stills/index.ts", { eager: true });

/** What `?range=` can say. Without it all five stand there. */
const KEYS = ["all", ...STRETCHES.map((s) => s.key)] as const;
const DAY_OF_STILL = dmy(READ, true), ATH_OF_STILL = Date.UTC(2026, 0, 14);

/**
 * The picture moves as soon as the reader does, and after four seconds in any case. Without a graphics
 * card its first frames hold the page up for most of a second, and the words come before that.
 */
const moved = (): Promise<void> => (navigator.userActivation?.hasBeenActive ? Promise.resolve() : new Promise((go) => {
  const off = new AbortController(), on = () => { off.abort(); clearTimeout(id); go(); }, id = setTimeout(on, 4000);
  for (const e of ["pointermove", "pointerdown", "wheel", "keydown"]) addEventListener(e, on, { capture: true, passive: true, signal: off.signal });
}));
const scene = () => Promise.all([import("./scene"), moved()]).then(([m]) => m);

function useSpot() {
  const d = useMoneroLive(), s = d.status.market, has = hasData(s);
  // the feed begins with zeros, so a zero is no reading
  return { usd: has ? d.price : null, chg: has && d.change24h ? d.change24h / 100 : null, btc: has ? d.btcRatio : null, phase: s.phase, at: freshAt(s) };
}

/** The two records of the answers, or the price of this minute once it is beyond one of them, and the five stretches: the longest has the same two. */
function useEver({ ever: { hi, lo }, ranges, meta }: Answers) {
  const s = useSpot(), now = { t: s.at, p: s.usd ?? 0 }, ever = { hi: now.p > hi.p ? now : hi, lo: now.p && now.p < lo.p ? now : lo };
  return { ever: meta.data ? ever : null, five: ranges.map((r, i) => (r && i === 4 ? { ...r, ...ever } : r)) };
}

/** A day, as it stands in the text and as a machine reads it. */
const When = ({ iso }: { iso: string }) => <time dateTime={iso}>{iso.length > 4 ? dmy(Date.parse(iso), true) : iso}</time>;
const Out = ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to} target="_blank" rel="noopener noreferrer">{children}</a>;

export default function Markets() {
  const h = [useMarketHistory(7), useMarketHistory(30), useMarketHistory(90), useMarketHistory(365, true)];
  const tickers = useTickers();
  const a = React.useMemo(() => answers(h), h);
  const all = React.useMemo(() => venues(tickers.data), [tickers.data]);
  return (
    <>
      <Ridges a={a} />
      <div className="wrap">
        <Figures a={a} all={all} tickers={tickers} />
        <InFigures a={a} />
        <Candles fine={h[3].fine} asked={!h[3].loading} />
        <Bitcoin year={h[3].btc.deep} dollars={a.ranges[3]?.chg ?? null} asked={!h[3].loading} />
        <Side peers={h[1].peers} top={h[1].top} />
        <Jars all={all} tickers={tickers} />
        <Doors />
        <Places />
        <p className="src end">Nothing on this page is advice to buy or to sell.</p>
      </div>
    </>
  );
}

/* ── the stage ───────────────────────────────────────────────────── */

/** What stands under the title is true of the picture behind it: at first the still, then the feed's. */
function lede(r: Reading | null): string {
  const drawn = r ? r.r.filter((s) => s !== null) : [], ends = drawn.map((s) => s.t[s.t.length - 1]), days = [...new Set(ends.map((t) => dmy(t, true)))];
  const near = r?.r[0], far = r ? r.r[4] : true;
  const end = !r ? `Every ridge ends on ${DAY_OF_STILL}.` : ends.every((t) => isToday(t)) ? "Every ridge ends today." : days.length === 1 ? `Every ridge ends on ${days[0]}.` : "Each ridge ends at its newest price.";
  return (r && !(near && far) ? "The nearer a ridge, the shorter its time. " : `${near && isToday(near.t[near.t.length - 1]) ? "This week stands" : "A week"} in front, ${yearsSince(r?.r[4]?.t.at(-1) ?? READ)} years at the back. `) + end;
}

function Ridges({ a }: { a: Answers }) {
  const [range, pick] = useUrlState({ key: "range", values: KEYS, fallback: "all", replace: true, clearAtFallback: true });
  const sel = KEYS.indexOf(range) - 1, turn = useStage();
  React.useEffect(() => turn({ sel }), [sel, turn]);

  // which picture stands there is known to the scene alone: it draws the old one until the new one is built
  const [live, setLive] = React.useState(false), was = React.useRef(false), tags = React.useRef<(HTMLSpanElement | null)[]>([]);
  const onFrame = React.useCallback((v: View, place: Place) => {
    const now = !!place("live");
    if (now !== was.current) setLive((was.current = now));
    const put = tags.current.flatMap((el, k) => {
      const p = v.w > 900 ? place("t" + k) : null, s = p && v.project(p), inside = s && s[0] < v.w;
      if (el) { el.style.visibility = inside ? "visible" : "hidden"; el.style.left = el.style.top = "0"; }
      // close to the edge a name moves in rather than being cut
      return el && inside ? [{ el, x: Math.min(s[0] + 12, v.w - el.offsetWidth - 10), y: s[1] }] : [];
    }).sort((p, q) => p.y - q.y);
    put.forEach((p, i) => {
      for (const q of put.slice(0, i)) if (p.y - q.y < 17 && Math.abs(p.x - q.x) < 180) p.y = q.y + 17;
      p.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    });
  }, []);

  const k = Math.max(0, sel), { ever, five } = useEver(a), drawn = live && a.picture ? a.picture.ath : ATH_OF_STILL;
  // the line of this card goes to the highest summit of the picture, which has to be the one it names
  const Summit = !ever || dmy(ever.hi.t, true) === dmy(drawn, true) ? Pin : Plain;
  return (
    <Stage id="markets" scene={scene} data={a.picture} onFrame={onFrame}>
      <div className="crumb" />
      {/* the name of the page comes first for who hears it: the site says this title on arrival */}
      <h1 id="page-title" className="t"><span className="sr-only">Markets: </span>One price, <br />seen from <em>five distances.</em></h1>
      <p className="lede">{lede(live && a.picture ? a.picture : null)}</p>
      <Quote />
      <div className="tags">
        {STRETCHES.map((s, i) => <span key={s.key} ref={(el) => { tags.current[i] = el; }} className="ktag" style={onStill("markets", "t" + i)}>{s.name.toLowerCase()}{live && a.ranges[i] ? <Change r={a.ranges[i]} all={i === 4} /> : null}</span>)}
      </div>
      <Summit at="ath" className="ath">
        <span className="m">The highest summit</span><b>{usd(ever?.hi.p)}</b>
        <p>{ever ? `${day(ever.hi.t)}. The lowest was ${usd(ever.lo.p)}, in ${month(ever.lo.t)}.` : "No answer from CoinGecko yet."}</p>
      </Summit>
      <div className="pin stretch" role="status">
        <span className="m">{sel < 0 ? "Nearest ridge, 7 days" : STRETCHES[k].name}</span>
        <Stretch r={five[k]} asked={a.asked[k]} all={k === 4} />
      </div>
      <div className="dock">
        <div className="seg" role="group" aria-label="Which ridge to look at">
          {KEYS.map((key, i) => <button key={key} type="button" aria-pressed={range === key} onClick={() => pick(key)}>{i ? STRETCHES[i - 1].name : "All five"}</button>)}
        </div>
        <From a={a} />
      </div>
    </Stage>
  );
}
const Plain = ({ at: _, className, children }: { at: string; className: string; children: React.ReactNode }) => <div className={"pin " + className}>{children}</div>;

const times = (chg: number): string => "×" + (chg + 1 >= 10 ? Math.round(chg + 1) : (chg + 1).toFixed(1));
const Change = ({ r, all }: { r: Range | null; all: boolean }) => (r ? <i className={way(r.chg)}>{all ? times(r.chg) : pct(r.chg)}</i> : null);

/** The site's server thins a long answer out to 400 prices, and a year has one a day. So the lowest of 90 days can stand above the one of 30, and it says of how many prices it is the lowest. */
function Stretch({ r, asked, all }: { r: Range | null; asked: boolean; all: boolean }) {
  if (!r) return <><b>{NONE}</b><p>{asked ? "CoinGecko gives no answer for this stretch. The site keeps asking." : "Lowest and highest in this stretch."}</p></>;
  const to = isToday(r.last.t) ? "today" : day(r.last.t);
  return (
    <>
      <b>{usd(r.lo.p)} to {usd(r.hi.p)}</b>
      <p>{all ? "Drawn so that each doubling is the same climb." : `Lowest and highest of ${r.n} prices in this stretch, ${pct(r.chg)} from its first price to ${to}.`}{r.status === "live" ? "" : " Kept from an older answer, there is no new one."}</p>
    </>
  );
}

function Quote() {
  const s = useSpot();
  return <div className="quote"><b>{usd(s.usd)}</b><span><i className={way(s.chg)}>{pct(s.chg)}</i> in 24 hours</span></div>;
}

/** Whose prices these are, and whether they still come. The newest speaks for the ridges and for the price of this minute, and what is older beside it is named. */
function From({ a }: { a: Answers }) {
  const s = useSpot(), who = <Out to={HISTORY}>CoinGecko</Out>, ridges = a.ranges.flatMap((r, i) => (r ? [{ is: STRETCHES[i].name.toLowerCase(), old: r.status === "stale", at: r.last.t }] : []));
  const all = [...ridges, ...(s.usd ? [{ is: "price", old: s.phase === "stale", at: s.at }] : [])], old = all.filter((g) => g.old);
  const newest = [...all].sort((x, y) => y.at - x.at || +x.old - +y.old)[0], days = [...new Set(old.map((g) => g.at).sort((x, y) => x - y).map((t) => dmy(t)))];
  const names = ridges.length > 1 && ridges.every((r) => r.old) ? "every ridge" : old.map((g) => g.is).join(", ");
  return (
    <span className="m low prov-from">
      {!newest ? s.phase === "error" ? <>{who} · unavailable</> : <>Prices from {who}, no answer yet</>
        : newest.old ? <>{who} · stale · reconnecting, last {came(newest.at)}</>
        : <>Prices from {who}, {came(newest.at)}{days.length ? ` · stale: ${names} (${days.length > 1 ? `${days[0]} to ${days.at(-1)}` : days[0]})` : ""}</>}
    </span>
  );
}

/* ── in figures ──────────────────────────────────────────────────── */

const aged = (phase: string, at: number): string => (phase === "stale" ? ` · stale${at ? `, ${dmy(at)}` : ""}` : "");

function Figures({ a, all, tickers }: { a: Answers; all: Venue[]; tickers: ReturnType<typeof useTickers> }) {
  const s = useSpot(), { ever } = useEver(a), c = a.coin, old = aged(a.meta.status, a.meta.at);
  const li = (k: string, v: string, p: React.ReactNode) => <li key={k}><span className="m">{k}</span><b>{v}</b><p>{p}</p></li>;
  return (
    <ul className="now">
      {li("In dollars", usd(s.usd), pct(s.chg) + " in 24 hours" + aged(s.phase, s.at))}
      {li("In bitcoin", plain(s.btc), "XMR / BTC" + aged(s.phase, s.at))}
      {li("All coins together", big(c?.is.marketCap), (c?.is.rank ? nth(c.is.rank) : NONE) + " of all coins" + aged(c?.status ?? "", 0))}
      {li("Traded in 24 hours", big(all.reduce((sum, v) => sum + v.usd, 0)), `on ${all.length || NONE} ${all.length === 1 ? "exchange" : "exchanges"}` + aged(tickers.status, tickers.at))}
      {li("Highest ever", usd(ever?.hi.p), (ever ? dmy(ever.hi.t, true) : NONE) + old)}
      {li("Lowest ever", usd(ever?.lo.p), (ever ? dmy(ever.lo.t, true) : NONE) + old)}
    </ul>
  );
}

/** The picture in figures, for who does not see it. */
function InFigures({ a }: { a: Answers }) {
  const { five } = useEver(a);
  return (
    <div className="sr-only">
      <table data-stretches="">
        <caption>The five stretches in figures, in dollars. Lowest and highest are of the prices drawn above, and since 2014 of all prices on this page</caption>
        <thead><tr><th scope="col">Stretch</th><th scope="col">First</th><th scope="col">Lowest</th><th scope="col">Highest</th><th scope="col">Last</th><th scope="col">Change</th></tr></thead>
        <tbody>
          {STRETCHES.map((s, i) => {
            const r = five[i];
            return (
              <tr key={s.key}>
                <th scope="row">{s.name}</th>
                {r ? [r.first, r.lo, r.hi, r.last].map((x, n) => <td key={n}>{usd(x.p)}, {dmy(x.t, true)}</td>) : <td colSpan={4}>{a.asked[i] ? "No answer from CoinGecko" : NONE}</td>}
                <td>{r ? (i === 4 ? times(r.chg) : pct(r.chg)) + aged(r.status, r.last.t) : NONE}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Bitcoin(p: Omit<React.ComponentProps<typeof InBitcoin>, "now">) {
  return <InBitcoin {...p} now={plain(useSpot().btc)} />;
}

/* ── what stands fixed ───────────────────────────────────────────── */

function Doors() {
  return (
    <section className="b two2">
      <div>
        <h2 className="t">Doors <em>that closed</em></h2>
        <p className="mut lead" data-fact="">Some of the largest exchanges stopped trading it. In <When iso={CLOSED.year} /> alone {CLOSED.many} did, by reports that <Out to={CLOSED.href}>TRM Labs</Out> cites. No price comes through a closed door any more.</p>
      </div>
      <ul className="shut">
        {DOORS.map((d) => <li key={d.who} data-fact=""><span className="num"><When iso={d.day} /></span><b><Out to={d.href}>{d.who}</Out></b><p>{d.what}</p></li>)}
      </ul>
    </section>
  );
}

function Places() {
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">Without <em>an exchange</em></h2>
          <p>These report no volume, so there is no number beside them. What matters more is who holds the coins during the trade.</p>
        </div>
        <span className="src">Read on <When iso={READ_ON} /></span>
      </div>
      <div className="tw" data-wide="" role="region" aria-label="Ways to trade without an exchange" tabIndex={0}>
        <table className="tb1 dir">
          <thead><tr><th scope="col">Where</th><th scope="col">What it is</th><th scope="col">Trades XMR against</th><th scope="col">Who holds the coins</th></tr></thead>
          <tbody>
            {PLACES.map((p) => (
              <tr key={p.name} {...(p.href ? { "data-fact": "" } : {})}>
                <th scope="row">{p.href ? <Out to={p.href}>{p.name}</Out> : p.name}</th><td>{p.what}</td><td>{p.against}</td><td><em className={p.safe ? "up" : "warn"}>{p.holds}</em></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
