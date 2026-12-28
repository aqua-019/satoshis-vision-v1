/**
 * landing/Code.tsx — the card of the code on Home: the last ten releases of the main network and of the test network, and the last
 * twenty merges, as lights on one line, and under it the newest of each as a fact with its link. All of it is what the feed says.
 * It comes with the feeds, after the first load.
 */
import * as React from "react";
import { day } from "./dates";
import type { Milestone } from "./feeds";
import { Tag } from "./bits";

export interface Release {
  readonly tag: string;
  readonly name: string;
  readonly at: number;
  readonly href: string | null;
  readonly early: boolean;
}
export interface Merge {
  readonly number: string;
  readonly title: string;
  readonly at: number;
  readonly by: string;
  readonly href: string | null;
}
export interface CodeFeed {
  readonly main: readonly Release[];
  readonly test: readonly Release[];
  readonly merges: readonly Merge[];
  readonly milestone: Milestone | null;
}

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (typeof v === "object" && v !== null ? (v as Json) : {});
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.map(obj) : []);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const https = (v: unknown) => (/^https:\/\//.test(str(v)) ? str(v) : null);
const newest = <T extends { at: number }>(all: T[], most: number) => all.filter((x) => Number.isFinite(x.at)).sort((a, b) => b.at - a.at).slice(0, most);

/** What the card shows of an answer, or null if that is nothing. */
export function codeOf(answer: unknown): CodeFeed | null {
  const { status, releases, merged, milestone: m } = obj(answer);
  if (status !== "live") return null;
  const of = (v: unknown) => newest(list(v).filter((r) => str(r.tag)).map((r) => ({ tag: str(r.tag), name: str(r.name), at: Date.parse(str(r.publishedAt)), href: https(r.url), early: r.prerelease === true })), 10);
  const goal = obj(m), counted = typeof goal.closedItems === "number" && typeof goal.openItems === "number" && goal.closedItems + goal.openItems > 0 && str(goal.title) !== "";
  const code: CodeFeed = {
    main: of(obj(releases).mainnet),
    test: of(obj(releases).stressnet),
    merges: newest(list(merged).filter((x) => str(x.title)).map((x) => ({ number: String(x.number), title: str(x.title), at: Date.parse(str(x.mergedAt)), by: str(x.author), href: https(x.url) })), 20),
    milestone: counted ? { name: str(goal.title), closed: goal.closedItems as number, open: goal.openItems as number, href: https(goal.url) } : null,
  };
  return code.main.length || code.test.length || code.merges.length || code.milestone ? code : null;
}

/** A milestone with more items than this has no light for each. */
const MOST = 84;
const DAY = 864e5, HIGH = 256, WATER = 132, SIDE = 20;
/** "v0.18.5.5" is 0.18.5.5, and "v0.19.0.0-beta.3.1" is beta 3.1. */
export const short = (tag: string) => {
  const m = /-(alpha|beta|rc)\.?([\d.]+)$/.exec(tag);
  return m ? `${m[1]} ${m[2]}` : tag.replace(/^v/, "");
};

interface Stand { x: number; y: number; name: string; left?: number; top?: number; newest: boolean }
export interface Places { from: number; to: number; main: Stand[]; test: Stand[]; merges: number[]; ticks: { x: number; words: string }[] }

/**
 * Where everything stands in a picture `width` px wide. `measure`: how wide a name is, px. A release has a stem: those of the main
 * network above the line, those of the test network below it. From the newest to the oldest each looks for room for its name, on its
 * own level first and then on the other, to the right and then to the left. A name never lies on another one, on a stem or over the
 * edge. Where there is no room, the release keeps a short stem without a name.
 */
export function layout({ main, test, merges }: CodeFeed, now: number, width: number, measure: (name: string) => number): Places {
  const first = Math.min(...main.map((r) => r.at), ...test.map((r) => r.at), ...merges.map((m) => m.at), now - 90 * DAY);
  const from = first - (now - first) * 0.036, x = (t: number) => SIDE + ((width - SIDE - 28) * (t - from)) / (now - from);
  const place = (all: readonly Release[], below: boolean): Stand[] => {
    const boxes: { l: number; r: number; t: number; b: number }[] = [], stems: { x: number; t: number; b: number }[] = [], levels = below ? [38, 68] : [84, 48];
    const free = (b: { l: number; r: number; t: number; b: number }, X: number, top: number, bottom: number) =>
      b.l >= 6 && b.r <= width - 6 && !boxes.some((o) => (b.l < o.r + 4 && b.r > o.l - 4 && b.t < o.b + 3 && b.b > o.t - 3) || (X > o.l - 3 && X < o.r + 3 && top < o.b && bottom > o.t)) && !stems.some((s) => s.x > b.l - 3 && s.x < b.r + 3 && s.t < b.b && s.b > b.t);
    return all.map((r, i) => {
      const X = x(r.at), name = short(r.tag), wide = measure(name);
      let got: { Y: number; box: { l: number; r: number; t: number; b: number } } | null = null;
      for (const level of [levels[i % 2], levels[(i + 1) % 2]])
        for (const right of [true, false]) {
          const Y = below ? WATER + level : WATER - level, t = below ? Y - 7 : Y - 2, b = { l: right ? X + 5 : X - 5 - wide, r: right ? X + 5 + wide : X - 5, t, b: t + 14 };
          if (!got && free(b, X, Math.min(WATER, Y), Math.max(WATER, Y))) got = { Y, box: b };
        }
      if (got) boxes.push(got.box);
      const Y = got ? got.Y : below ? WATER + 18 : WATER - 18;
      stems.push({ x: X, t: Math.min(WATER, Y), b: Math.max(WATER, Y) });
      return { x: X, y: Y, name: got ? name : "", left: got?.box.l, top: got?.box.t, newest: i === 0 };
    });
  };
  const ticks: Places["ticks"] = [], d = new Date(from);
  for (const t = new Date(Date.UTC(d.getUTCFullYear(), Math.ceil(d.getUTCMonth() / 3) * 3, 1)); t.getTime() < now; t.setUTCMonth(t.getUTCMonth() + 3)) {
    const X = x(t.getTime()), [, month, year] = day(t.toISOString()).split(" ");
    if (X > 24 && X < width - 24) ticks.push({ x: X, words: t.getUTCMonth() ? month : `${month} ${year}` });
  }
  return { from: x(from), to: x(now), main: place(main, false), test: place(test, true), merges: merges.map((m) => x(m.at)), ticks };
}

/** `on`: which merge is lit. The grains lie closer and wider where there was more work. They are the same at every drawing. */
function paint(canvas: HTMLCanvasElement, p: Places, on: number): void {
  const w = canvas.clientWidth, k = Math.min(2, window.devicePixelRatio || 1), c = canvas.getContext("2d");
  if (!c) return;
  canvas.width = Math.round(w * k);
  canvas.height = HIGH * k;
  c.scale(k, k);
  c.globalCompositeOperation = "lighter";
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, near = () => r() + r() + r() - 1.5;
  const dot = (x: number, y: number, s: number, colour: string, a: number) => { c.globalAlpha = a; c.fillStyle = colour; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); };
  const glow = (x: number, y: number, s: number, rgb: string, a: number) => { const g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.25, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - s, y - s, 2 * s, 2 * s); };
  const stem = (x: number, y: number, colour: string) => { const g = c.createLinearGradient(0, WATER, 0, y); g.addColorStop(0, colour + "cc"); g.addColorStop(1, colour + "22"); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - 0.5, Math.min(WATER, y), 1, Math.abs(y - WATER)); };
  for (let i = 0; i < w * 9; i++) {
    const x = p.from + (p.to - p.from) * r(), work = p.merges.reduce((s, m) => s + Math.exp(-((x - m) ** 2) / 90), 0);
    dot(x, WATER + near() * (1.1 + Math.min(5, work * 2.1)), 0.35 + 0.35 * r(), r() < 0.3 ? "#ffd9a0" : "#ff7a1a", (0.2 + 0.45 * r()) * Math.min(1, 0.35 + (x - p.from) / (p.to - p.from)));
  }
  for (const m of p.main) { stem(m.x, m.y, "#ffb24a"); glow(m.x, WATER, m.newest ? 22 : 13, "255,120,30", m.newest ? 0.95 : 0.6); dot(m.x, WATER, m.newest ? 3.2 : 2.2, "#ffe3b8", 1); }
  for (const s of p.test) { stem(s.x, s.y, "#4fe0a4"); glow(s.x, s.y, s.newest ? 16 : 9, "79,224,164", s.newest ? 0.8 : 0.5); dot(s.x, s.y, s.newest ? 2.8 : 1.8, "#d6ffec", 1); }
  p.merges.forEach((x, i) => { glow(x, WATER, i === on ? 15 : 7, "255,220,170", i === on ? 0.9 : 0.5); dot(x, WATER, i === on ? 2.6 : 1.3, "#fff6e8", 1); });
  c.globalAlpha = 1;
  c.fillStyle = "#3a332b";
  for (const t of p.ticks) c.fillRect(t.x, 228, 1, 5);
}

const OUT = { target: "_blank", rel: "noopener noreferrer" } as const;
const Go = ({ href, className, children, ...rest }: { href: string | null; className?: string; children: React.ReactNode } & React.HTMLAttributes<HTMLElement>) =>
  href ? <a href={href} className={className} {...OUT} {...rest}>{children}</a> : <div className={className} {...rest}>{children}</div>;
const Fact = ({ k, n, href, s, children }: { k: string; n: string; href: string | null; s: string; children?: React.ReactNode }) => (
  <Go href={href}>
    <span className="h-k">{k}</span>
    <b>{n}</b>
    {children}
    <small>{s}</small>
  </Go>
);
const ago = (t: number, now: number) => { const n = Math.floor(now / DAY) - Math.floor(t / DAY); return n < 1 ? "today" : n === 1 ? "1 day ago" : `${n} days ago`; };
const on = (t: number) => day(new Date(t).toISOString());
let pen: CanvasRenderingContext2D | null | undefined;

export function Code({ code }: { code: CodeFeed }) {
  const { main, test, merges, milestone } = code;
  const line = React.useRef<HTMLDivElement>(null), canvas = React.useRef<HTMLCanvasElement>(null);
  const [places, setPlaces] = React.useState<Places | null>(null);
  // the newest has a fact of its own, so the line begins with the one before it
  const [lit, setLit] = React.useState(1), at = Math.min(lit, merges.length - 1), merge = merges[at];
  const now = Date.now();
  React.useEffect(() => {
    const el = line.current;
    if (!el) return;
    const draw = () => {
      pen ??= document.createElement("canvas").getContext("2d");
      if (!pen || !el.clientWidth) return;
      pen.font = `italic 500 13.5px ${getComputedStyle(el).getPropertyValue("--f-serif")}`;
      setPlaces(layout(code, Date.now(), el.clientWidth, (s) => pen!.measureText(s).width));
    };
    const watch = new ResizeObserver(draw);
    watch.observe(el);
    void document.fonts?.ready.then(draw);
    return () => watch.disconnect();
  }, [code]);
  React.useEffect(() => void (places && canvas.current && paint(canvas.current, places, at)), [places, at]);
  const point = (e: React.PointerEvent) => {
    if (!places?.merges.length || !line.current) return;
    const x = e.clientX - line.current.getBoundingClientRect().left, i = places.merges.reduce((a, m, k) => (Math.abs(m - x) < Math.abs(places.merges[a] - x) ? k : a), 0);
    if (Math.abs(places.merges[i] - x) < 40) setLit(i);
  };
  const key = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    if (merges[at + step]) setLit(at + step);
  };
  const all = main.length + test.length + merges.length;
  return (
    <div className="h-col h-code" data-hm-news="code">
      <h3>
        Codebase <Tag>GitHub, hourly</Tag>
      </h3>
      {all ? (
        <div className="h-line" ref={line} onPointerMove={point} role="img" aria-label={`The last ${main.length} releases, ${test.length} of the test network and ${merges.length} merges on one line in time, each of them a light`}>
          <canvas ref={canvas} />
          {places?.main.map((r, i) => (r.name ? <em key={`m${i}`} style={{ left: r.left, top: r.top }}>{r.name}</em> : null))}
          {places?.test.map((r, i) => (r.name ? <em key={`t${i}`} className="is-test" style={{ left: r.left, top: r.top }}>{r.name}</em> : null))}
          {places?.ticks.map((t) => <time key={t.words + t.x} style={{ left: t.x }}>{t.words}</time>)}
        </div>
      ) : null}
      {merge ? (
        <Go href={merge.href} className="h-merge" onKeyDown={key}>
          <span aria-live="polite">
            <b>#{merge.number}</b> {[merge.title, merge.by, on(merge.at).replace(/ \d+$/, "")].filter(Boolean).join(" · ")}
          </span>
        </Go>
      ) : null}
      <div className="h-facts">
        {main[0] ? <Fact k="Newest release" n={main[0].tag} href={main[0].href} s={`${on(main[0].at)} · ${ago(main[0].at, now)}`}>{main[0].name && main[0].name !== main[0].tag ? <span>{main[0].name}</span> : null}</Fact> : null}
        {merges[0] ? <Fact k="Newest merge" n={`#${merges[0].number}`} href={merges[0].href} s={[on(merges[0].at), merges[0].by].filter(Boolean).join(" · ")}><span>{merges[0].title}</span></Fact> : null}
        {test[0] ? <Fact k="Test network" n={short(test[0].tag)} href={test[0].href} s={`${on(test[0].at)} · ${test[0].tag.split("-")[0]}${test[0].early ? ", prerelease" : ""}`}>{test[0].name && test[0].name !== test[0].tag ? <span>{test[0].name}</span> : null}</Fact> : null}
        {milestone ? (
          <Fact k={`Milestone · ${milestone.name}`} n={`${milestone.closed} of ${milestone.closed + milestone.open} closed`} href={milestone.href} s={`${milestone.open} still open`}>
            {milestone.closed + milestone.open > MOST ? null : <span className="h-items" aria-hidden="true">{Array.from({ length: milestone.closed + milestone.open }, (_, i) => <i key={i} className={i < milestone.closed ? undefined : "is-open"} />)}</span>}
          </Fact>
        ) : null}
      </div>
    </div>
  );
}
