/**
 * The drawings below the stage, ported from docs/v7-mockups/pages/src/live/31-mkt-page.js. There they
 * were made for one width and one set of prices; here the width is that of the box, and the axes
 * follow what the feed says.
 */
import * as React from "react";
import type { Candle, GroupMember, GroupResult, MarketHistory, PriceSamples, SeriesStatus } from "@/data/useMarketHistory";
import type { Ticker, TickersResult } from "@/data/useTickers";
import { cssColor } from "@/design/canvasColor";
import { MON, cvs, dmy, dotg, glowline, hm, lin, txt, useDrawing, type Draw } from "@/stage/draw";
import { big, isToday, monthName, nth, pct, short, ticks, usd, way } from "./price/say";

/** The mockup's row of chances, as "@/stage/geo" has it. Taken from there, the name of one more file would stand in the script of every page. */
const rng = (s: number) => (): number => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Nine coins and nine exchanges in the same nine colours, Monero in the first. */
const COL = ["#FF9A4A", "#FFD25E", "#6FD8FF", "#8CFFB8", "#B99BFF", "#FF7A9E", "#C4F0FF", "#FFB2F6", "#9AA7FF"];
const UP = "#5BE39A", DOWN = "#FF7A8E";
const DAY = 864e5;

type C = CanvasRenderingContext2D;
type Css = Parameters<Draw>[3];
/** The inks of the theme: numbers beside an axis, the axis itself, and the lines behind. */
const inks = (css: Css) => ({ word: css("--low"), axis: `rgba(${css("--ink")}, .25)`, line: `rgba(${css("--ink")}, .10)` });

/** Said in place of a drawing, and in its room: before the first answer, and when none came. */
export const Quiet = ({ asked = false }: { asked?: boolean }) => <p className="quiet src prov-none">{asked ? "CoinGecko · unavailable. The site keeps asking." : "No answer from CoinGecko yet"}</p>;
/** When an answer came. */
export const came = (at: number): string => (at ? `${dmy(at)}, ${hm(at)} UTC` : "answer unknown");
/** Said above a drawing whose answer is an old one. */
export const Old = ({ status, at }: { status: SeriesStatus; at: number }) =>
  status === "stale" ? <p className="old src prov-old">CoinGecko · stale · reconnecting, last {came(at)}</p> : null;

/* ── thirty days, four hours at a time ───────────────────────────── */

/** Where the candles stand in a box of w by h. */
function plot(O: Candle[], c: C, w: number, h: number) {
  const low = Math.min(...O.map((o) => o.l)), high = Math.max(...O.map((o) => o.h)), more = (high - low) * 0.035 || high * 0.01;
  const lo = low - more, hi = high + more, base = h - 44, at = ticks(lo, hi, 6);
  c.font = '500 12.5px "JetBrains Mono"';
  const edge = Math.max(44, ...at.map((v) => c.measureText(short(v)).width + 4)), x0 = edge + 18, step = (w - x0 - 12) / Math.max(1, O.length - 1);
  return { base, at, edge, step, x: (i: number) => x0 + i * step, y: (v: number) => base - ((v - lo) / (hi - lo)) * (base - 14) };
}

function needle(c: C, o: Candle, x: number, y: (v: number) => number, step: number): void {
  const col = o.c >= o.o ? UP : DOWN, y0 = y(Math.max(o.o, o.c)), y1 = y(Math.min(o.o, o.c));
  const line = (a: number, b: number, wide: number) => { c.lineWidth = wide; c.beginPath(); c.moveTo(x, a); c.lineTo(x, b); c.stroke(); };
  c.globalAlpha = 0.95; c.strokeStyle = col;
  line(y(o.h), y(o.l), step < 3 ? 0.7 : 1.2);
  // on a narrow screen there is no room for two rows of grains
  if (step < 5) return line(y0, Math.max(y1, y0 + 1), Math.max(1.3, step * 0.75));
  const n = Math.max(1, Math.round((y1 - y0) / 3.4));
  c.shadowColor = col; c.shadowBlur = 7;
  for (let j = 0; j < n; j++) {
    const at = n === 1 ? (y0 + y1) / 2 : y0 + ((j + 0.5) * (y1 - y0)) / n;
    dotg(c, x - 1.55, at, 1.75, col, 0.95); dotg(c, x + 1.55, at, 1.75, col, 0.95);
  }
  c.shadowBlur = 0;
}

function axes(c: C, O: Candle[], P: ReturnType<typeof plot>, w: number, css: Css): void {
  const ink = inks(css), left = P.edge + 10, day = (P.step * DAY) / (median(O) || DAY), every = [1, 2, 3, 5, 7, 10, 15].find((n) => n * day >= 90) ?? 30;
  for (const v of P.at) { lin(c, left, P.y(v), w, P.y(v), ink.line); txt(c, short(v), P.edge, P.y(v) + 4, ink.word, "right"); }
  lin(c, left, P.base + 3, w, P.base + 3, ink.axis);
  let last = "";
  O.forEach((o, i) => {
    const s = dmy(o.t), d = new Date(o.t);
    if (s !== last && d.getUTCHours() === 0 && d.getUTCDate() % every === 0) txt(c, s, Math.min(P.x(i), w - 24), P.base + 24, ink.word, "center");
    last = s;
  });
}
/** The time from one candle to the next. */
const median = (O: Candle[]): number => (O.length > 1 ? O.slice(1).map((o, i) => o.t - O[i].t).sort((a, b) => a - b)[(O.length - 1) >> 1] : 0);

export function Candles({ fine, asked }: { fine: MarketHistory["fine"]; asked: boolean }) {
  const O = fine.data, n = O.length, [at, look] = React.useState(-1);
  // all the needles without the axes, so that a move of the pointer has to draw only one of them
  const kept = React.useRef<HTMLCanvasElement | null>(null), here = React.useRef<ReturnType<typeof plot>>();
  const draw = (c: C, w: number, h: number, css: Css, i: number) => {
    if (!n) return;
    const P = (here.current = plot(O, c, w, h));
    axes(c, O, P, w, css);
    if (i < 0 || !kept.current) {
      const cv = (kept.current = document.createElement("canvas")), k = cvs(cv, w, h);
      O.forEach((o, j) => needle(k, o, P.x(j), P.y, P.step));
    }
    c.globalAlpha = i < 0 ? 1 : 0.5;
    c.drawImage(kept.current, 0, 0, w, h);
    if (i < 0 || !O[i]) return;
    needle(c, O[i], P.x(i), P.y, P.step);
    lin(c, P.x(i), 8, P.x(i), P.base, css("--low"), [3, 5]);
  };
  const box = useDrawing(O, (c, w, h, css) => { kept.current = null; draw(c, w, h, css, at); });
  React.useEffect(() => {
    const el = box.current, cv = el?.querySelector("canvas");
    if (el && cv?.width) draw(cvs(cv, el.clientWidth, el.clientHeight), el.clientWidth, el.clientHeight, (name) => cssColor(name, el), at);
  }, [at]);
  React.useEffect(() => look(-1), [O]);

  const o = O[at < 0 ? n - 1 : at], r = (v: number) => short(v).slice(1);
  // CoinGecko stamps a candle with the end of its four hours
  const read = o ? `four hours to ${dmy(o.t)}, ${hm(o.t)} open ${r(o.o)} high ${r(o.h)} low ${r(o.l)} close ${r(o.c)}` : "";
  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const P = here.current;
    if (P) look(Math.min(n - 1, Math.max(0, Math.round((e.clientX - e.currentTarget.getBoundingClientRect().left - P.x(0)) / P.step))));
  };
  const key = (e: React.KeyboardEvent) => {
    const from = at < 0 ? n - 1 : at, to = { ArrowLeft: from - 1, ArrowDown: from - 1, ArrowRight: from + 1, ArrowUp: from + 1, PageUp: from + 6, PageDown: from - 6, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    look(Math.min(n - 1, Math.max(0, to)));
  };
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">Thirty days, <em>four hours at a time</em></h2>
          <p>Each needle runs from the lowest to the highest price of four hours. The grains show where it opened and closed: green when it rose, red when it fell.</p>
        </div>
        <span className="src num" data-read="">{read || "—"}</span>
      </div>
      {n ? (
        <div
          ref={box} className="cv cand" role="slider" tabIndex={0} aria-label="Candles of the last thirty days, one after the other"
          aria-valuemin={1} aria-valuemax={n} aria-valuenow={(at < 0 ? n - 1 : at) + 1} aria-valuetext={read}
          onKeyDown={key} onPointerDown={point} onPointerMove={point} onPointerLeave={(e) => { if (e.pointerType === "mouse") look(-1); }} onBlur={() => look(-1)}
        >
          <Old {...fine} />
        </div>
      ) : <div className="cv cand"><Quiet asked={asked} /></div>}
    </section>
  );
}

/* ── priced in bitcoin ───────────────────────────────────────────── */

export function InBitcoin({ year, now, dollars, asked }: { year: MarketHistory["btc"]["deep"]; now: string; dollars: number | null; asked: boolean }) {
  const s = year.data && year.data.p.length > 1 ? year.data : null;
  const box = useDrawing(s && [s.t, s.p], (c, w, h, css) => { if (s) curve(c, w, h, css, s); });
  return (
    <section className="b two2 rev">
      <div ref={box} className="cv btc" role="img" aria-label={s ? "One XMR in bitcoin, day by day over one year" : "One XMR in bitcoin over one year: no answer yet"}>{s ? <Old {...year} /> : <Quiet asked={asked} />}</div>
      <div>
        <h2 className="t">Priced <em>in bitcoin</em></h2>
        <div className="big">{now}</div>
        <p className="mut lead">A dollar price mixes two things, Monero and the dollar.{s ? " " + against(s, dollars) : ""}</p>
      </div>
    </section>
  );
}

/** What the year was in bitcoin. `dollars` is the same year's change in dollars, as a share. */
function against({ t, p }: PriceSamples, dollars: number | null): string {
  const n = p.length - 1, low = p.indexOf(Math.min(...p)), up = Math.round((p[n] / p[low] - 1) * 100), chg = p[n] / p[0] - 1;
  const look = `Against bitcoin the year looks ${dollars === null ? "like this" : Math.abs(chg - dollars) < 0.1 ? "much the same" : "different"}: `;
  if (up < 1) return look + `one XMR ${isToday(t[n]) ? "now stands" : `stood, on ${dmy(t[n])},`} within 1% of its low.`;
  const y = (ms: number) => new Date(ms).getUTCFullYear(), from = monthName(t[low]) + (y(t[low]) === y(t[n]) ? "" : ` ${y(t[low])}`);
  return look + `from the low in ${from}, one XMR ${isToday(t[n]) ? "now buys" : `came to buy, by ${dmy(t[n])},`} ${up}% more of it.`;
}

function curve(c: C, w: number, h: number, css: Css, { t, p }: PriceSamples): void {
  const ink = inks(css), n = p.length, low = Math.min(...p), high = Math.max(...p), more = (high - low) * 0.12 || high * 0.05, lo = low - more, hi = high + more * 0.6;
  const at = ticks(lo, hi, 5), step = at.length > 1 ? at[1] - at[0] : hi - lo, digits = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
  c.font = '500 12.5px "JetBrains Mono"';
  const edge = Math.max(48, ...at.map((v) => c.measureText(v.toFixed(digits)).width + 4)), x0 = edge + 18, base = h - 44, r = rng(2);
  const X = (ms: number) => x0 + ((ms - t[0]) / (t[n - 1] - t[0])) * (w - x0 - 6), Y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - 16);
  for (const v of at) { lin(c, edge + 10, Y(v), w, Y(v), ink.line); txt(c, v.toFixed(digits), edge, Y(v) + 4, ink.word, "right"); }
  for (let x = x0, k = 0; x <= X(t[n - 1]); x += 3) {
    while (k < n - 1 && X(t[k + 1]) <= x) k++;
    const y = Y(p[k]);
    for (let q = base - 4; q > y + 3; q -= 6.4) {
      const f = 1 - (q - y) / (base - y);
      dotg(c, x + (r() - 0.5), q, 1.15, f > 0.7 ? "#FFD08A" : "#FF9A4A", (0.1 + 0.62 * f * f * f) * (0.6 + 0.4 * r()));
    }
  }
  glowline(c, p.map((v, i): [number, number] => [X(t[i]), Y(v)]), "#FFE9CF", 2, 14);
  dotg(c, X(t[n - 1]), Y(p[n - 1]), 5, "#fff");
  lin(c, edge + 10, base + 3, w, base + 3, ink.axis);
  months(c, t[0], t[n - 1], X, (x, s) => txt(c, s, x, base + 24, ink.word, "center"));
}

/** Names of months under an axis, each at its first day, as many as have room. */
function months(c: C, from: number, to: number, X: (ms: number) => number, say: (x: number, s: string) => void): void {
  const wide = ((X(to) - X(from)) / (to - from)) * 30.4 * DAY, every = [1, 2, 3, 4, 6].find((n) => n * wide >= 90) ?? 12, d = new Date(from);
  for (let m = d.getUTCMonth() + 1, y = d.getUTCFullYear(), ms = Date.UTC(y, m); ms <= to; ms = Date.UTC(y, ++m)) {
    if (m % 12 % every === 0 && X(ms) < X(to) - 8) say(X(ms), MON[m % 12]);
  }
}

/* ── side by side for thirty days ────────────────────────────────── */

type Line = { name: string; col: string; t: number[]; p: number[]; end: number; is?: GroupMember };

export function Side({ peers, top }: { peers: GroupResult; top: GroupResult }) {
  const [which, set] = React.useState<"peers" | "top">("peers"), [said, say] = React.useState("");
  // a coin keeps its colour while the page is open, also when the ranking moves
  const kept = React.useRef<Record<string, Map<string, number>>>({ peers: new Map(), top: new Map() });
  const group = which === "peers" ? peers : top;
  const lines = React.useMemo(() => {
    const own = kept.current[which], here = group.data.map((s) => s.label);
    for (const k of [...own.keys()]) if (!here.includes(k)) own.delete(k);
    return group.data.map((s): Line => {
      if (!own.has(s.label)) own.set(s.label, s.label === "XMR" ? 0 : COL.findIndex((_, i) => i > 0 && ![...own.values()].includes(i)));
      const i = s.data.findIndex((v) => v > 0), t = s.t?.length === s.data.length && i >= 0 ? s.t.slice(i) : [], p = t.length > 1 ? s.data.slice(i).map((v) => (v / s.data[i]) * 100) : [];
      return { name: s.label, col: COL[Math.max(0, own.get(s.label)!)], t, p, end: p.length ? p[p.length - 1] / 100 - 1 : NaN, is: group.members.find((m) => m.symbol === s.label) };
    });
  }, [group, which]);
  const drawn = lines.filter((s) => s.p.length), rank = [...lines].sort((a, b) => (Number.isNaN(a.end) ? 1 : Number.isNaN(b.end) ? -1 : b.end - a.end));
  const box = useDrawing(drawn.map((s) => [s.name, s.col, s.t, s.p]), (c, w, h, css) => race(c, w, h, css, drawn));
  const first = rank[0], last = rank.filter((s) => s.p.length).at(-1);
  const pick = (k: "peers" | "top") => { set(k); say(k); };
  const many = drawn.length === 1 ? (which === "peers" ? "One privacy coin" : "One of the largest coins") : `${drawn.length} ${which === "peers" ? "privacy coins" : "of the largest coins"}`;
  const told = !drawn.length ? "No answer from CoinGecko yet." : `${many}. First is ${first.name} with ${pct(first.end)}${drawn.length > 1 ? `, last is ${last!.name} with ${pct(last!.end)}` : ""}.`;
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">Side by side <em>for thirty days</em></h2>
          <p>All of them start at the same line. What moves them apart is only the change since then.</p>
        </div>
        <div className="seg" role="group" aria-label="Which coins">
          <button type="button" aria-pressed={which === "peers"} onClick={() => pick("peers")}>Privacy coins</button>
          <button type="button" aria-pressed={which === "top"} onClick={() => pick("top")}>The largest coins</button>
        </div>
      </div>
      <p className="sr-only" role="status">{said && told}</p>
      <div className="pg">
        <div ref={box} className="cv race" role="img" aria-label={`Thirty days of ${which === "peers" ? "the privacy coins" : "the largest coins"}, from the same start`}>{drawn.length ? <Old status={group.status} at={Math.max(...drawn.map((s) => s.t[s.t.length - 1]))} /> : <Quiet asked={group.attempted} />}</div>
        <ol className="rank">
          {rank.map((s) => (
            <li key={s.name} style={{ "--c": s.col } as React.CSSProperties}>
              <i /><b>{s.name}<small>{[s.is?.rank ? nth(s.is.rank) : "", usd(s.is?.price, 3)].filter(Boolean).join(", ")}</small></b><span className={"num " + way(s.end)}>{pct(s.end)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function race(c: C, w: number, h: number, css: Css, S: Line[]): void {
  if (!S.length) return;
  const ink = inks(css), base = h - 40, all = S.flatMap((s) => s.p), lo = Math.min(...all) - 3, hi = Math.max(...all) + 3;
  const from = Math.min(...S.map((s) => s.t[0])), to = Math.max(...S.map((s) => s.t[s.t.length - 1]));
  const X = (ms: number) => 54 + ((ms - from) / (to - from || 1)) * (w - 64), Y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - 12);
  for (const v of ticks(lo - 100, hi - 100, 8)) { lin(c, 48, Y(100 + v), w, Y(100 + v), v ? ink.line : css("--low")); txt(c, (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + "%", 40, Y(100 + v) + 4, ink.word, "right"); }
  // Monero comes last, so that it lies on top
  for (const s of [...S].sort((a, b) => (a.name === "XMR" ? 1 : 0) - (b.name === "XMR" ? 1 : 0))) {
    const P = s.p.map((v, i): [number, number] => [X(s.t[i]), Y(v)]), main = s.name === "XMR", r = rng(3);
    if (main) for (let i = 0, was = -9; i < P.length; i++) {
      const [x, y] = P[i], z = Y(100), n = (Math.abs(z - y) / 6) | 0;
      if (x - was < 2.2) continue;
      was = x;
      for (let j = 1; j < n; j++) dotg(c, x + (r() - 0.5) * 2, y + ((z - y) * j) / n, 1.15, s.col, 0.5 * (1 - j / n) + 0.05);
    }
    glowline(c, P, s.col, main ? 3 : 1.6, main ? 18 : 5);
  }
  txt(c, dmy(from), 54, base + 26, ink.word); txt(c, isToday(to) ? "today" : dmy(to), w - 4, base + 26, ink.word, "right");
}

/* ── where it still trades ───────────────────────────────────────── */

export interface Venue { name: string; usd: number; pairs: number; odd: number }

/** The pairs of each exchange together, the largest first. */
export function venues(all: Ticker[]): Venue[] {
  const by = new Map<string, Venue>();
  for (const t of all) {
    if (!(t.volUsd > 0)) continue;
    const v = by.get(t.venue) ?? { name: t.venue, usd: 0, pairs: 0, odd: 0 };
    v.usd += t.volUsd; v.pairs++; if (t.anomalous) v.odd++;
    by.set(t.venue, v);
  }
  return [...by.values()].sort((a, b) => b.usd - a.usd);
}

export function Jars({ all, tickers }: { all: Venue[]; tickers: TickersResult }) {
  // as many grains as fit into a glass: 100,000 dollars each today, more when more is traded
  const most = all[0]?.usd ?? 0, ten = 10 ** Math.floor(Math.log10(most / 190 || 1)), grain = ten * [1, 2, 5, 10].find((k) => k * ten >= most / 190)!;
  const shown = all.slice(0, 8).filter((v) => v.usd >= grain * 0.9), rest = all.slice(shown.length);
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">Where it <em>still trades</em></h2>
          <p>{shown.length ? `One grain is $${grain.toLocaleString("en-US")} traded in the last 24 hours.` : "What each exchange traded in the last 24 hours."}</p>
        </div>
        <span className="src">Volumes reported by the exchanges, from CoinGecko</span>
      </div>
      {shown.length ? (
        <>
          <ul className="jars">{shown.map((v, k) => <Jar key={v.name} v={v} n={Math.max(1, Math.round(v.usd / grain))} k={k} wide={0.72 + (1.33 * v.usd) / most} />)}</ul>
          {rest.length ? <p className="src rest">And with less: {rest.map((v) => v.name).join(", ")}</p> : null}
          <Old {...tickers} />
        </>
      ) : <div className="cv jarless"><Quiet /></div>}
    </section>
  );
}

function Jar({ v, n, k, wide }: { v: Venue; n: number; k: number; wide: number }) {
  const col = COL[k % COL.length];
  const box = useDrawing([n, col], (c, w, h, css) => {
    const r = rng(12 + k), s = 15.4, per = Math.max(3, Math.floor((w - 14) / s)), base = h - 4;
    c.globalAlpha = 1; c.strokeStyle = `rgba(${css("--ink")}, .22)`; c.lineWidth = 1.2; c.beginPath();
    c.moveTo(1, 0); c.lineTo(1, base - 12); c.quadraticCurveTo(1, base + 2, 15, base + 2); c.lineTo(w - 15, base + 2); c.quadraticCurveTo(w - 1, base + 2, w - 1, base - 12); c.lineTo(w - 1, 0); c.stroke();
    c.shadowColor = col; c.shadowBlur = 9;
    for (let j = 0; j < n; j++) {
      const row = Math.floor(j / per), x = 7 + s / 2 + (j % per) * s + (row % 2 ? s * 0.25 : -s * 0.1) + (r() - 0.5) * 1.6;
      dotg(c, x, base - 9 - row * 13.2 + (r() - 0.5) * 1.4, 5.5, col, 0.5 + 0.5 * r());
    }
    c.shadowBlur = 0;
  });
  return (
    <li style={{ "--w": wide } as React.CSSProperties}>
      <div ref={box} className="jar" aria-hidden="true" />
      <b>{v.name}</b><span className="num">{big(v.usd)}</span><span className="num low">{v.pairs} {v.pairs === 1 ? "pair" : "pairs"}{v.odd ? `, ${v.odd} flagged` : ""}</span>
    </li>
  );
}
