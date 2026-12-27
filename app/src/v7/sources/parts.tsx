/**
 * What of the Sources page needs the feeds: the numbers over the stage, and all that stands below it. A script of
 * its own, so that the picture does not wait for it. The static file has both parts whole.
 */
import * as React from "react";
import { useLocation } from "react-router-dom";
import { useMoneroLive } from "@/data/DataContext";
import type { FeedStatus } from "@/data/feed-status";
import { getJSON } from "@/data/http";
import { poolCount } from "@/data/types";
import { useApiStatus } from "@/data/useApiStatus";
import { useReleaseLedger } from "@/data/useCachedFeed";
import { useNodePopulation } from "@/data/useNodePopulation";
import { usePolling } from "@/data/usePolling";
import { observeDrawable } from "@/design/usePageActive";
import { useStage } from "@/stage";
import { dotg, useDrawing } from "@/stage/draw";
import { rng } from "@/stage/geo";
import { stillOf, type Pose } from "@/stage/stills";
import { crons } from "../../../../vercel.json";
import { useCheckedAt, useStanding } from "../standing";
import type { RING } from "./facts";
import * as T from "./thread-data";

/* ── the feeds ──────────────────────────────────────────────────────────── */

/** Two feeds that no hook of the site reads. Front asks for them, both parts show them. */
type Asked = "pools" | "code";
type Answer = T.Heard & { value: string };
const NOTHING: Record<Asked, Answer> = { pools: { ...T.WAIT, value: T.DASH }, code: { ...T.WAIT, value: T.DASH } };
let answers = NOTHING;
const ears = new Set<() => void>();
const hear = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };

/** It is judged when it comes, and not again while no new one comes: a tab that lay hidden for an hour says nothing of a feed. */
function take(id: Asked, got: T.Given | null): boolean {
  // the reader has left, and that cut the request short
  if (!ears.size) return false;
  const was = answers[id];
  answers = { ...answers, [id]: got ? { ...got, state: Date.now() - got.at > T.LATE[id] ? "old" : "good" } : { ...was, state: was.at ? "old" : "none" } };
  ears.forEach((f) => f());
  return !!got;
}

/**
 * The site takes every answer of its feeds for a good one, also one with nothing in it: no blocks, no fees, no
 * count, no bitcoin. Its time is new then, and what it seems to bring is what was there before. Here only an answer
 * with the number is good. One without is enough as long as there was none; after that it takes two, as for the site.
 *
 * `had` belongs to what stands on the screen. A render writes into a copy, `seen`, which counts only when it got there:
 * React may begin a render over, and then the site's feed gives the same answer a new time, as if it were another one.
 */
interface Had { it: number; at: number; mark: unknown; asked: unknown; missed: number }
type Seen = Partial<Record<T.FeedId, Had>>;
const had: Seen = {};
/** `it` is the number, `mark` is another one with each answer that has it, and `asked` with each answer. The bitcoin price goes on moving without one: it is worked out from the new price and the old bitcoin. */
function brought(seen: Seen, id: T.FeedId, s: FeedStatus, it: number | undefined, mark: unknown = s.at, asked: unknown = s.at): T.Heard & { it?: number } {
  if (!s.at) return { state: s.fails ? "none" : "wait", at: 0 };
  const was = seen[id];
  if (it !== undefined && mark !== was?.mark) seen[id] = { it, at: s.at, mark, asked, missed: 0 };
  else if (was) seen[id] = was.asked !== asked ? { ...was, asked, missed: was.missed + 1 } : was.missed ? was : { ...was, at: s.at };
  const now = seen[id];
  return now ? { state: s.phase === "stale" || now.missed > 1 ? "old" : "good", at: now.at, it: now.it } : { state: "none", at: 0 };
}

/** What the census last counted. It forgets that when an answer fails, so the page keeps it. */
let counted: { nodes: number; tor: number; at: number } | null = null;

/** They stand in the page's own script. */
type Facts = { ring: typeof RING };

/** The twelve numbers and their threads, as this visit has heard of them. */
function useThreads({ ring }: Facts) {
  const live = useMoneroLive(), census = useNodePopulation(), asked = React.useSyncExternalStore(hear, () => answers, () => NOTHING);
  const fork = useStanding("fork"), checked = Date.parse(useCheckedAt("fork")), cascade = useApiStatus().data?.cascade;
  // the copy in the site may be days old, so the checks are late only if no newer one has come after a moment
  const [asOf, judge] = React.useState(0);
  React.useEffect(() => { const t = setTimeout(() => judge(Date.now()), 5000); return () => clearTimeout(t); }, [checked]);
  // the static file has no clock. After that the site's own feed renders this every few seconds
  const [up, stand] = React.useState(false);
  React.useEffect(() => stand(true), []);

  const taken = T.readCensus(census.data);
  if (taken) counted = taken;
  const seen = { ...had };
  React.useEffect(() => { Object.assign(had, seen); });
  const { status: s, price, btcRatio, btc, btcChg, change24h, blocks, hashrate, feeTiers, mempool } = live, waiting = poolCount(live);
  const site = {
    mempool: brought(seen, "mempool", s.mempool, waiting === "—" ? undefined : waiting, mempool),
    fees: brought(seen, "fees", s.fees, feeTiers[0], feeTiers),
    network: brought(seen, "network", s.network, hashrate || undefined),
    blocks: brought(seen, "blocks", s.blocks, blocks[0] && blocks[0].height + 1, blocks),
    market: brought(seen, "market", s.market, price || undefined),
    bitcoin: brought(seen, "bitcoin", s.market, btcRatio || undefined, `${btc} ${btcChg}`, `${price} ${change24h}`),
  };
  const feeds: Record<T.FeedId, T.Heard> = {
    ...site,
    nodes: census.status === "loading" ? T.WAIT : counted ? { state: taken && !taken.silent && census.at - taken.at < T.LATE.census ? "good" : "old", at: counted.at } : { state: "none", at: 0 },
    pools: asked.pools, code: asked.code,
    facts: fork ? { state: asOf - checked > T.LATE.facts ? "old" : "good", at: checked } : { state: "none", at: 0 },
  };
  const threads = T.NUMBERS.map((_, k) => T.threadOf(k, feeds));
  // each is asked only where its thread has something, and then its number is there
  const w = T.write, it = (id: keyof typeof site) => site[id].it!;
  const values = [
    () => w.price(it("market")), () => w.bitcoin(it("bitcoin")), () => w.whole(it("blocks")), () => w.whole(it("mempool")), () => w.mining(it("network")),
    () => w.whole(counted!.nodes), () => w.whole(counted!.tor), () => asked.pools.value, () => fork!.label, () => asked.code.value,
    () => w.fee(it("fees"), it("market")), () => `1 in ${ring.size}`,
  ].map((say, k) => (threads[k].state === "good" || threads[k].state === "old" ? say() : T.DASH));
  const nodes = T.nodesName(cascade ? (cascade.networks.mainnet ?? cascade.referenceCount) + Number(cascade.primaryConfigured) : 0);
  return { threads, values, name: (id: T.EndId) => (id === "node" ? nodes : T.ENDS[id].name), now: up ? Date.now() : 0 };
}

/* ── over the stage ─────────────────────────────────────────────────────── */

/** Where the still has a place, from its own middle and in its own pixels: there the label stands until the picture moves. */
function onStill(name: string) {
  const { wide, tall } = stillOf("sources") ?? {}, at = (p?: Pose) => {
    const M = p?.M, v = p?.places?.[name];
    if (!M || !v) return [0, 0];
    const row = (i: number) => M[i] * v[0] + M[i + 4] * v[1] + M[i + 8] * v[2] + M[i + 12];
    return [((row(0) / row(3)) * p.w) / 2, ((-row(1) / row(3)) * p.h) / 2].map(Math.round);
  };
  const [x, y] = at(wide), [x2, y2] = at(tall);
  return { "--x": x, "--y": y, "--x2": x2, "--y2": y2 };
}
const spots = Object.fromEntries([...T.NUMBERS.map((_, k) => "n" + k), ...T.END_IDS.map((_, s) => "s" + s), "ring"].map((name) => [name, onStill(name)]));

export function Front({ apart, ...facts }: Facts & { apart: () => void }) {
  const { threads, values, name, now } = useThreads(facts), set = useStage();
  const [i, pick] = React.useState(0), turn = React.useRef(0), [said, say] = React.useState("");
  usePolling("record", async (signal) => take("pools", T.readPools(await getJSON("/api/feeds?src=blockattr", { signal }))));
  usePolling("market", async (signal) => take("code", T.readCode(await getJSON("/api/feeds?src=codebase", { signal }))));

  const { end } = T.NUMBERS[i], { c, text, pace } = T.ENDS[end], own = T.isOwn(end), from = own ? "Made here" : "From outside";
  const break_ = T.broke(threads[i], now, end);
  const pull = (k: number) => {
    const { end } = T.NUMBERS[k];
    pick(k);
    set({ pick: k, turn: ++turn.current });
    say(`${values[k]}, ${T.labelOf(k, values[k])}. ${T.isOwn(end) ? "Made here" : "From outside"}: ${name(end)}. ${T.ENDS[end].text} ${T.broke(threads[k], now) || T.ENDS[end].pace}`);
  };

  // what breaks and what holds again is drawn, and said once for all the numbers that hang on it
  const before = React.useRef(threads);
  React.useEffect(() => {
    const was = before.current, other = threads.filter((t, k) => t.state !== was[k].state);
    before.current = threads;
    set(Object.fromEntries(threads.map((t, k) => ["off" + k, t.state === "old" ? 1 : t.state === "none" ? 2 : 0])));
    const again = was.filter((t, k) => T.isBroken(t) && threads[k].state === "good").map((t) => `Good answers again from ${t.who}.`);
    const news = [...new Set([...other.map((t) => T.broke(t, Date.now())), ...again])].filter(Boolean);
    if (news.length) say(news.join(" "));
  }, [threads.map((t) => t.state).join()]);

  // beside a still nothing else asks when a number comes or is pulled
  React.useEffect(apart);

  return (
    <>
      <div className="dock">
        <button type="button" className="btn pri" onClick={() => pull((i + 1) % T.NUMBERS.length)}>Pull the next one →</button>
        <span className="sr-only" role="status">{said}</span>
      </div>
      <div className="pin" style={{ "--pin": c } as React.CSSProperties}>
        <span className="m">{from}</span>
        <b>{name(end)}</b>
        <p>{text}</p>
        <p className="ev">{threads[i].state === "old" && <strong>STALE · reconnecting</strong>}{break_ || pace}</p>
      </div>
      <div className="tags">
        {T.NUMBERS.map(({ end }, k) => (
          <button key={k} type="button" className="ntag hang" data-at={"n" + k} data-state={threads[k].state} aria-pressed={k === i} onClick={() => pull(k)} style={{ "--c": T.ENDS[end].c, ...spots["n" + k] } as React.CSSProperties}>
            <b>{values[k]}</b><span>{T.labelOf(k, values[k])}</span>
            {threads[k].state === "old" ? <i>{T.stale(threads[k].at, now)}</i> : end === "model" ? <i>MODEL</i> : null}
          </button>
        ))}
        {T.END_IDS.map((id, s) => <span key={id} className={"stag2 hang" + (id === end ? " on" : "")} data-at={"s" + s} style={{ "--c": T.ENDS[id].c, ...spots["s" + s] } as React.CSSProperties}>{name(id)}</span>)}
        <span className="stag2 hang rg" data-at="ring" style={spots.ring as React.CSSProperties}>xmr.irish, the one door</span>
      </div>
    </>
  );
}

/* ── below it ───────────────────────────────────────────────────────────── */

const JOBS = T.jobsOf(crons), TRIPS = JOBS.reduce((n, job) => n + job.trips, 0);
const grain = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

/** One dot for each time that a job runs, at its minute. One that runs often has lines of six. */
function Day({ job, i }: { job: T.Job; i: number }) {
  const lines = job.minutes.length > 15 ? Math.ceil(job.minutes.length / 6) : 0;
  const box = useDrawing(job, (c, W, H) => {
    const cw = (W - 24) / 24, g = cw / 6.7;
    for (const h of job.hours) job.minutes.forEach((m, j) => {
      const x = 12 + h * cw + (lines ? ((j % 6) + 0.5) * g : ((m + 0.5) / 60) * (cw - g)), y = lines ? (Math.floor(j / 6) + 0.5) * g : H / 2;
      if (!lines) glow(c, x, y, g * 1.7, job.c, "55");
      dotg(c, x, y, g * (lines ? 0.33 : 0.34), job.c, 0.5 + 0.5 * grain(h * 97 + j * 13 + i * 7));
    });
  });
  return (
    <li style={{ "--c": job.c, "--lines": lines } as React.CSSProperties}>
      <div><b>{job.name}</b><span className="num">{job.pace}</span></div>
      <div ref={box} className={lines ? "run6 many" : "run6"} role="img" aria-label={`${job.trips.toLocaleString("en-US")} ${job.trips === 1 ? "trip" : "trips"} a day`} />
    </li>
  );
}
function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, a: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour + a); g.addColorStop(1, colour + "00");
  c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** One of the three states of a thread: 0 holds, 1 is silent, 2 has nothing left. */
function Strand({ k }: { k: number }) {
  const box = useDrawing(k, (c, W) => {
    const r = rng(k + 4), colour = "#FFC46B", at = (x: number) => [24 + x * (W - 48), 40 + Math.sin(x * 3.1416) * 34 + x * 28];
    for (let i = 0; i < 520; i++) {
      const x = r(), p = at(x);
      let a = 0.35 + 0.6 * r();
      if (k === 1) a *= Math.floor(x * 13) % 3 === 1 ? 0.1 : 0.5;
      if (k === 2 && x > 0.4) {
        if (x >= 0.62) continue;
        p[1] += ((x - 0.4) / 0.22) ** 2 * 52; p[0] -= (x - 0.4) * 120; a *= 0.6;
      }
      dotg(c, p[0] + (r() - 0.5) * 2.4, p[1] + (r() - 0.5) * 2.4, 1.5, k === 2 ? "#A89F92" : colour, a);
    }
    const end = ([x, y]: number[], col: string, R: number) => { glow(c, x, y, R, col, "88"); dotg(c, x, y, 5, col); };
    end(at(0), k === 2 ? "#7a736a" : colour, 26);
    if (k < 2) return end(at(1), colour, k ? 14 : 26);
    c.globalAlpha = 0.8; c.strokeStyle = "#A89F92"; c.lineWidth = 1.4; c.beginPath(); c.arc(at(1)[0], at(1)[1], 5, 0, 6.3); c.stroke();
  });
  return <div ref={box} className="strand" aria-hidden="true" />;
}

/**
 * How long each address took, by the reader's own browser and on the requests that this page makes anyway.
 * They are collected from the start, and written down only while the table can be seen: every few seconds one comes.
 */
function Answered() {
  const [{ ms, at }, see] = React.useState<{ ms: Record<string, number>; at: number }>({ ms: {}, at: 0 }), box = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    let all = { ms: {}, at: 0 }, on = false;
    const eye = new PerformanceObserver((list) => {
      // one that failed took no time to answer, and neither did one that the browser had kept
      const good = (list.getEntries() as PerformanceResourceTiming[]).filter((e) => e.initiatorType === "fetch" && (e.responseStatus ?? 200) === 200 && e.transferSize > 0);
      if (!good.length) return;
      const now = Object.fromEntries(good.map((e) => { const u = new URL(e.name); return [T.short(u.pathname + u.search), Math.round(e.duration)]; }));
      all = { ms: { ...all.ms, ...now }, at: performance.timeOrigin + good[good.length - 1].responseEnd };
      if (on) see(all);
    });
    eye.observe({ type: "resource", buffered: true });
    const off = observeDrawable(box.current!, (is) => { on = is; if (is) see(all); });
    return () => { off(); eye.disconnect(); };
  }, []);
  return (
    <section className="b" ref={box}>
      <div className="sh">
        <div><h2 className="t">Look <em>for yourself</em></h2><p>These are the addresses that this page reads, and how long each one took.</p></div>
        <span className="src">Measured in your browser{at ? `, ${T.time(at)} UTC` : ""}</span>
      </div>
      <div className="tw" data-wide tabIndex={0} role="group" aria-label="The addresses that this page reads">
        <table className="tb1">
          <thead><tr><th>Address</th><th>What it brings</th><th>Comes from</th><th className="r">Kept for</th><th className="r">Answered in</th></tr></thead>
          <tbody>{T.LOOK.map(([address, brings, from, kept]) => { const a = T.short(address); return <tr key={a}><td className="num">{a}</td><td>{brings}</td><td>{from}</td><td className="r num">{kept}</td><td className="r num">{a in ms ? `${ms[a].toLocaleString("en-US")} ms` : T.DASH}</td></tr>; })}</tbody>
        </table>
      </div>
    </section>
  );
}

const ALL = "https://github.com/aqua-019/satoshis-vision-v1/pulls?q=is%3Amerged";
/** The newest changes of the site. The header's number leads here. */
function Changes() {
  const { ledger, state } = useReleaseLedger(), rows = ledger?.pulls.slice(0, 6) ?? [], read = Date.parse(ledger?.polledAt ?? "");
  const place = useLocation();
  // on a page that is loaded the browser goes to the anchor by itself; the router leaves that to the page
  React.useEffect(() => { document.getElementById(place.hash.slice(1))?.scrollIntoView(); }, [place]);
  const kept = rows.length ? " This is the last list that your browser has kept." : "";
  return (
    <section className="b two2" id="release-notes">
      <div>
        <h2 className="t">What changed <em>lately</em></h2>
        <p className="mut lead">Every change has a number and a public note. The newest is on top.</p>
        <a className="btn" href={ALL} target="_blank" rel="noopener noreferrer">All of them ↗</a>
      </div>
      <div className="rel" data-state={state === "live" && !rows.length ? ledger!.store : state}>
        <p className="src">{state === "mismatch" ? `Something else answered in place of the list, so it is not shown.${kept}`
          : state === "fail" ? `No answer from /api/releases.${kept}`
          : !ledger ? "The newest six stand here once the server has answered."
          : !rows.length ? "The server has no list yet. That is not the same as no changes."
          : `Read from GitHub${read ? ` ${T.day(read)}, ${T.time(read)} UTC` : ""}`}</p>
        <ul>{rows.map(({ v, note, date, url }) => <li key={v}><a className="num" href={url} target="_blank" rel="noopener noreferrer">{v}</a><b>{T.titleOf(note)}</b><span className="num low">{T.day(Date.parse(date))}</span></li>)}</ul>
      </div>
    </section>
  );
}

export function Below(facts: Facts) {
  const { threads, values, name, now } = useThreads(facts), { ring } = facts, price = threads[0].state === "good" ? values[0] : null;

  /** How the end of a thread did in this visit: its worst number, and which ones that is, if others hold. */
  const heard = (id: T.EndId) => {
    if (id === "model") return <>A payment hides its sender among {ring.size} since <a href={ring.href} target="_blank" rel="noopener noreferrer">{ring.since}</a>.</>;
    const mine = T.NUMBERS.flatMap((n, k) => (n.end === id ? [k] : [])), bad = mine.filter((k) => T.isBroken(threads[k])), t = threads[bad[0]];
    if (bad.length) return <><strong>{bad.length < mine.length ? bad.map((k) => T.labelOf(k, values[k])).join(", ") + ": " : ""}{T.broke(t, now, id)}</strong></>;
    const at = Math.min(...mine.map((k) => threads[k].at));
    return at ? `Last good answer ${T.when(at, now)}` : "No answer yet in this visit";
  };

  return (
    <>
      <section className="b">
        <div className="sh"><div><h2 className="t">{TRIPS.toLocaleString("en-US")} trips <em>a day</em></h2><p>One grain is one trip that our server makes on its own clock, whether somebody reads or not. Your browser never goes along: it speaks to xmr.irish and to nobody else.</p></div></div>
        <div className="hours num" aria-hidden="true">{[0, 6, 12, 18, 24].map((h) => <span key={h}>{String(h).padStart(2, "0")}:00</span>)}</div>
        <ul className="day">{JOBS.map((job, i) => <Day key={job.path} job={job} i={i} />)}</ul>
      </section>
      <section className="b">
        <div className="sh"><div><h2 className="t">When a thread <em>breaks</em></h2><p>A number is real, or it is old and says so, or it is a dash. It is never a guess.</p></div></div>
        <div className="three3">
          <div><Strand k={0} /><b className="nx">{price ?? "A number"}</b><p>The source answers.</p></div>
          <div><Strand k={1} /><b className="nx dim">{price ?? "A number"} <span>{price ? T.age(threads[0].at, now) : "and its age"}</span></b><p>It is silent for a while. You see the last good number and its age.</p></div>
          <div><Strand k={2} /><b className="nx off">{T.DASH}</b><p>There is nothing good left to show.</p></div>
        </div>
      </section>
      <section className="b">
        <div className="sh"><div><h2 className="t">Where a thread <em>can end</em></h2><p>Six places outside, and two here with you. For words, not for numbers, the server also reads X, getmonero.org and monero.observer.</p></div></div>
        <ul className="ends">{T.END_IDS.map((id) => (
          <li key={id} data-end={id} style={{ "--c": T.ENDS[id].c } as React.CSSProperties}><i /><div><b>{name(id)}</b><p>{T.ENDS[id].text}</p><span className="num">{T.ENDS[id].pace}</span><span className="src">{heard(id)}</span></div></li>
        ))}</ul>
      </section>
      <Answered />
      <Changes />
    </>
  );
}
