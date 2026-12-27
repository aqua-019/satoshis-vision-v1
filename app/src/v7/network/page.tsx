/**
 * Network: a day of Monero round one dial, block by block, and under it what the network does.
 * Ported from #p-network in docs/v7-mockups/pages/src/live.
 *
 * One value of the day (day.ts) feeds the dial, its marks, the list and the counts, so a new block
 * moves them together. Every other figure comes from its own feed, and is an em-dash until it is there.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { hasData, type FeedKey } from "@/data/feed-status";
import { poolBytes, poolCount, type MoneroLive } from "@/data/types";
import { useMoneroLive } from "@/data/DataContext";
import { useNodePopulation } from "@/data/useNodePopulation";
import { Pin, Stage } from "@/stage";
import { dmy, hm } from "@/stage/draw";
import { R } from "../../../scripts/routes.mjs";
import { DAY_BLOCKS, dayOf, read, sameDay, type Blk, type Facts, type FeeRow, type Point } from "./day";
import { perGrain, type Cell, type Picture } from "./dial";
import { Disc, Fees, LEVELS, Room, Waits, Work, grainOf } from "./drawings";
import { FACTS, GROWS, LIST, type Fact } from "./facts";
import { useDial } from "./flat";
import { foundBy, hueOf, shares, type Found, type Mark, type Names } from "./names";
import { useReads, type Held } from "./reads";
import { useStanding } from "../standing";
import { DASH, cents, coin, cut, dollars, limit, long, many, nano, nf, rate, si, size, spoken } from "./words";

import.meta.glob("./stills/index.ts", { eager: true });

const NAMED = 240, LATEST = 10;
/** The recorder is always some blocks behind the chain. Up to half an hour of them is its own pace; more is a record that has stopped. */
const BEHIND = 15;

const REST = " The rest of the day is not on our record right now.";
const SAY = ["Height: payments in the block", "Height: the block’s size", "Height: how long it took"];
const VIEWS = ["Payments", "Size", "Waiting time"];

/** What stands in a drawing that has nothing to draw. */
const why = (h: Held<unknown>, there: boolean): string | null => (there ? null : h.silent ? "Our own record does not answer right now." : "Not read yet.");
const at = (ms: number) => `${hm(ms)} UTC`;
/** A node has answered. No chain has a difficulty of nought: an answer without one says nothing. */
const answered = (live: MoneroLive) => hasData(live.status.network) && live.difficulty > 0;
/** A public node mostly runs restricted. Then it tells no software version, 0 blocks beside the chain whatever it has, and the size of its chain rounded up to 5 GiB (core_rpc_server.cpp, on_get_info). */
const tells = (live: MoneroLive) => live.version !== "";

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>;
}
/** A fixed fact with its day and the place that says so. */
function Since({ id, on }: { id: keyof typeof FACTS; on?: boolean }) {
  const f: Fact = FACTS[id];
  return <span data-fact={id}>{on ? `${dmy(f.day, true)}, ${f.text}` : `${f.text} since ${dmy(f.day, true)}`}: <Out href={f.href}>{f.at}</Out></span>;
}

/** The last of these that was not being read: while the keyboard is in a list, its rows stay where they are. A link that was pressed with the mouse keeps the focus too, and holds nothing. */
function useCalm<T>(value: T) {
  const [inside, setInside] = React.useState(false), held = React.useRef(value);
  if (!inside) held.current = value;
  return [held.current, { onFocus: (e: React.FocusEvent) => setInside(e.target.matches(":focus-visible")), onBlur: (e: React.FocusEvent) => setInside(e.currentTarget.contains(e.relatedTarget)) }] as const;
}

export default function Network() {
  const live = useMoneroLive(), { status } = live;
  const reads = useReads(live.blocks[0]);
  const { data: census, status: asked } = useNodePopulation();
  const listed = status.blocks.phase === "live", record = reads.record.value;

  const kept = React.useRef<readonly Blk[]>([]);
  const made = React.useMemo(() => dayOf(record, live.blocks, listed, kept.current[kept.current.length - 1]?.h), [record, live.blocks, listed]);
  if (!sameDay(kept.current, made)) kept.current = made;
  const day = kept.current, f = React.useMemo(() => read(day), [day]);
  const nodes = census && census.status !== "unavailable" ? census : null;
  const has = (k: FeedKey) => (k === "network" ? answered(live) : hasData(status[k]));

  const [view, setView] = React.useState(0);
  const who = reads.names.value, open = nodes?.split.clear ?? 0, hidden = nodes ? nodes.split.tor + nodes.split.i2p : 0;
  // as one word, because an answer about the finders that says the same as the last one is no new picture
  const hues = React.useMemo(() => day.map((b, i) => (who && i >= day.length - NAMED ? ((f) => (f.open ? "" : hueOf(f.pool)))(foundBy(who, b.h, b.hash)) : "")).join(), [day, who]);
  const picture = React.useMemo((): Picture => ({
    day: day.map((b): Cell => [b.h, b.t, b.size, b.tx, b.wait]), who: hues.split(","),
    busiest: f?.busiest?.h ?? null, longest: f?.longest?.h ?? null,
    nodes: [open, hidden],
  }), [day, f, hues, open, hidden]);
  const { due, flat, tags, onFrame } = useDial(picture, view);

  const none = why(reads.record, day.length > 0), per = f ? perGrain(f.tx) : 1;
  return (
    <>
      <Stage id="network" scene={() => import("./scene")} data={picture} onFrame={onFrame}>
        {due ? <canvas ref={flat} className="flat" aria-hidden="true" /> : null}
        <div className="crumb" />
        <h1 id="page-title" className="t">One day of Monero, <em>block by block.</em></h1>
        <p className="lede">
          {many(f && day.length, "block")} and {many(f && f.tx, "payment")},<br />standing where the clock put them.<br />One grain is {per > 1 ? many(per, "payment") : "one payment"}.
          {f?.short ? REST : null}
        </p>
        <Dial box={tags} last={f && f.last} />
        <Marks f={f} nodes={nodes && nodes.split} />
        <div className="dock">
          <div className="seg" role="group" aria-label="What the height of a block shows">
            {VIEWS.map((v, i) => <button key={v} type="button" aria-pressed={i === view} onClick={() => setView(i)}>{v}</button>)}
          </div>
          <span className="m low say" aria-live="polite">{SAY[view]}</span>
        </div>
      </Stage>
      <div className="wrap">
        <Now live={live} />
        <section className="b two2">
          <div>
            <h2 className="t">Two minutes is an average, <em>not a promise</em></h2>
            <p className="mut lead">Finding a block is luck, so the waits scatter. One grain is one block, stacked by how long it took. The line is what pure chance would give. Miners write the times themselves, so some are a little off.</p>
            <ul className="figs2">
              {([[f && f.mean, "on average"], [f && f.middle, "the middle one"]] as const).map(([s, t]) => <li key={t}><b>{s === null ? DASH : `${nf(s)} s`}</b><span>{t}</span></li>)}
              {([[(s: number) => s < 60, "took less than a minute"], [(s: number) => s >= 600, "took ten minutes or more"]] as const).map(([is, t]) => <li key={t}><b>{f ? nf(f.waits.filter(is).length) : DASH}</b><span>{t}</span></li>)}
            </ul>
            <p className="src more"><span className="chip model">Model</span> the line of pure chance</p>
            <p className="src more"><Since id="target" /></p>
          </div>
          <Waits waits={f ? f.waits : NOTHING} none={none} />
        </section>
        <RoomToGrow day={day} f={f} none={none} free={has("network") ? live.blockWeightMedian : null} most={has("network") ? live.blockWeightLimit : null} record={reads.record} />
        <Finders day={day} names={reads.names} />
        <Effort day={day} f={f} past={reads.past} none={none} />
        <Cost fees={reads.fees} last={f ? f.last.h : Infinity} floors={has("fees") || has("network") ? live.feeTiers : NOTHING} price={has("market") ? live.price : null} priced={status.market.at} />
        <Open nodes={nodes} failed={census?.status === "unavailable" || asked === "error"} />
        <Latest day={day} names={reads.names.value} />
        <Node live={live} />
      </div>
    </>
  );
}
const NOTHING: readonly number[] = [];

/* ── on the picture ───────────────────────────────────────────────────── */

/** What stands on the dial. `data-at`: its place in the scene. */
function Dial({ box, last }: { box: React.RefObject<HTMLDivElement>; last: Blk | null }) {
  return (
    <div className="tags" ref={box}>
      <span className="ytag t0" data-at="now" aria-hidden="true"><b>Now</b></span>
      <span className="ytag t6" data-at="h6" aria-hidden="true">6 h ago</span>
      <span className="ytag t12" data-at="h12" aria-hidden="true">12 h ago</span>
      <span className="ytag t18" data-at="h18" aria-hidden="true">18 h ago</span>
      <span className="ytag tw0" data-at="who" aria-hidden="true">Who found them</span>
      <div className="core" data-at="core"><div>
        <span className="m">Newest block</span>
        <b>{last ? `#${nf(last.h)}` : DASH}</b>
        <i>{last ? `${many(last.tx, "payment")}, ${at(last.t * 1e3)}` : `${DASH} payments`}</i>
      </div></div>
    </div>
  );
}

function Marks({ f, nodes }: { f: Facts | null; nodes: { clear: number; tor: number; i2p: number; total: number } | null }) {
  const busiest = f && f.busiest, longest = f && f.longest;
  return (
    <>
      <Pin at="busiest" className="full">
        <span className="m">The busiest one</span>
        <b>{many(busiest && busiest.tx, "payment")}</b>
        <p>{busiest ? `Block #${nf(busiest.h)}, at ${at(busiest.t * 1e3)}.` : `Block ${DASH}`}</p>
      </Pin>
      <Pin at="nodes" className="around">
        <span className="m">Around it</span>
        <b>{many(nodes && nodes.total, "public node")}</b>
        <p>One light each{nodes && !nodes.tor && !nodes.i2p ? "" : `, violet for the ${nodes ? nf(nodes.tor + nodes.i2p) : DASH} ${nodes?.i2p ? "behind Tor or in I2P" : "behind Tor"}`}.</p>
      </Pin>
      <Pin at="wait" className="wait">
        <span className="m">The longest wait</span>
        <b>{longest ? long(longest.wait!) : DASH}</b>
        <p>A gap in the ring is time in which nobody found a block{f?.missing ? `, or one that our record has missed: ${nf(f.missing)}` : ""}.</p>
      </Pin>
    </>
  );
}

/* ── under it ─────────────────────────────────────────────────────────── */

function Now({ live }: { live: MoneroLive }) {
  const { status } = live, net = answered(live), fork = useStanding("fork");
  const waiting = hasData(status.mempool) ? poolCount(live) : DASH, bytes = hasData(status.mempool) ? poolBytes(live) : null;
  const row = (name: string, value: string, under: string) => <li key={name}><span className="m">{name}</span><b>{value}</b><p>{under}</p></li>;
  /** A figure that is not read any more says from when it is. */
  const said = (k: FeedKey, words: string) => { const s = status[k]; return s.phase === "stale" ? `as of ${at(s.at)}` : words; };
  return (
    <ul className="now">
      {row("Hashrate", net && live.blockTarget > 0 ? rate(live.difficulty / live.blockTarget) : DASH, said("network", "worked out, not measured"))}
      {row("Difficulty", net ? si(live.difficulty) : DASH, said("network", "changes with every block"))}
      {row("Waiting now", waiting === DASH ? `${DASH} payments` : many(waiting, "payment"), said("mempool", bytes === null ? DASH : size(bytes)))}
      {row("Payments ever", net && live.txCountTotal ? nf(live.txCountTotal) : DASH, said("network", ""))}
      {row("The chain", net && live.databaseSize ? size(live.databaseSize) : DASH, said("network", net && !tells(live) ? "as this node keeps it, rounded up" : "as this node keeps it"))}
      {row("Next upgrade", fork ? fork.label : DASH, "FCMP++")}
    </ul>
  );
}

const RoomToGrow = React.memo(function RoomToGrow({ day, f, free, most, none, record }: { day: readonly Blk[]; f: Facts | null; free: number | null; most: number | null; none: string | null; record: Held<unknown> }) {
  const span = f && Math.round(f.hours);
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">Room <em>to grow</em></h2>
          <p>Each grain is a block, as high as it was big. Up to {free === null ? DASH : limit(free)} a miner keeps the whole reward. Above that, a bigger block costs a part of it, so the size only grows when people really need it.</p>
        </div>
        <span className="src">
          {span === 1 ? "Last hour" : `Last ${span ?? DASH} hours`}, from {f && !record.value ? "the list of the newest blocks" : "our own record"}{record.value && record.silent ? `, which last answered at ${at(record.at)}` : ""}
        </span>
      </div>
      <Room day={day} free={free} most={most} none={none} />
      <p className="src more"><Since id="free" /> · <span>How a block grows with demand: <Out href={GROWS}>Moneropedia</Out></span></p>
    </section>
  );
});

const MARKS: readonly [Mark, string, string?][] = [
  ["proven", "Proven", "The block itself shows it."],
  ["claimed", "Claimed", "The pool says so on its own list."],
  ["none", "Not known"],
];
/** The mark and the pool's name, which leads to its own page. */
function Finder({ found: { mark, pool, open } }: { found: Found }) {
  return (
    <span className={`pk ${mark}`} style={{ "--c": hueOf(pool) } as React.CSSProperties}>
      <i />{pool ? pool.page ? <a href={pool.page} target="_blank" rel="noopener noreferrer">{pool.name}</a> : pool.name : open ? "Not looked at yet" : "Not known"}
      <span className="sr-only">{pool ? `, ${mark}` : ""}</span>
    </span>
  );
}

const Finders = React.memo(function Finders({ day, names }: { day: readonly Blk[]; names: Held<Names> }) {
  const n = names.value;
  const all = React.useMemo(() => (n ? shares(day.slice(-NAMED).filter((b) => b.h >= n.from).map((b) => foundBy(n, b.h, b.hash))) : []), [day, n]);
  const [list, calm] = useCalm(all), blocks = list.reduce((s, p) => s + p.marks.length, 0), open = list.reduce((s, p) => s + p.open, 0);
  const unknown = n && !n.claims ? "The pools’ lists do not answer right now, and we don’t guess." : `No clear claim, and we don’t guess. Not looked at yet: ${blocks ? nf(open) : DASH}.`;
  return (
    <section className="b two2 rev">
      <div className="pools" {...calm}>
        {blocks ? (
          <ul>
            {list.map(({ pool, marks }) => (
              <li key={pool?.id ?? ""} data-pool={pool?.id ?? "none"} style={{ "--c": hueOf(pool) } as React.CSSProperties}>
                <span className="who">{pool ? pool.page ? <a href={pool.page} target="_blank" rel="noopener noreferrer">{pool.name}</a> : pool.name : "Not known"}</span>
                <span className="n">{nf(marks.length)}</span>
                <span className="sr-only">{(["proven", "claimed"] as const).flatMap((m) => { const c = marks.filter((x) => x === m).length; return c ? [c < marks.length ? `${c} ${m}` : m] : []; }).join(", ")}</span>
                <span className="marks" aria-hidden="true">{marks.map((m, i) => <i key={i} className={m} />)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="nil"><b>{DASH}</b> {why(names, false)}</p>}
      </div>
      <div>
        <h2 className="t">Who found <em>the last {blocks > 1 ? nf(blocks) : "blocks"}</em></h2>
        <p className="mut lead">A pool gets its name here only when the block proves it, or when the pool lists the block as its own. The mark shows which.</p>
        <ul className="mk">{MARKS.map(([m, t, p]) => <li key={m}><i className={m} /><b>{t}</b><p>{p ?? unknown}</p></li>)}</ul>
        <p className="src more">
          Every block and its proof is on <a href={R.LIVE_MEMPOOL}>the Mempool page</a>{n && names.silent ? `. Names last read at ${at(names.at)}` : ""}{n?.claims && n.lists.silent ? `. The pools’ lists last read at ${at(n.lists.at)}` : ""}
        </p>
      </div>
    </section>
  );
});

const Effort = React.memo(function Effort({ day, f, past, none }: { day: readonly Blk[]; f: Facts | null; past: Held<Point[]>; none: string | null }) {
  const [years, setYears] = React.useState(true), [heard, hear] = React.useState("");
  const points = React.useMemo((): readonly Point[] => {
    const own = day.map((b): Point => [b.t, b.difficulty]), all = past.value ?? [], end = all.length ? all[all.length - 1][0] : 0;
    return !years ? own : all.length ? [...all, ...own.slice(-1).filter((p) => p[0] > end)] : all;
  }, [day, past.value, years]);
  const first = past.value?.[0], now = f ? f.last.difficulty : past.value?.[past.value.length - 1][1];
  const tell = (all: boolean) => all
    ? `Difficulty is the number of tries a block takes on average. It was ${first ? `${spoken(first[1])} on ${dmy(first[0] * 1e3, true)}` : DASH} and stands at ${now ? spoken(now) : DASH} today. Each line is ten times the one below.`
    : `It moves a little with every block, so that the next ones keep taking about two minutes.${f?.short ? REST : ""}`;
  /** What a button changed is read out, and not the difficulty of each new block. */
  const show = (all: boolean, name: string) => <button type="button" aria-pressed={years === all} onClick={() => { setYears(all); hear(tell(all)); }}>{name}</button>;
  return (
    <section className="b">
      <div className="sh">
        <div><h2 className="t">The work behind <em>every block</em></h2><p className="work">{tell(years)}</p><span className="sr-only" aria-live="polite">{heard}</span></div>
        <div className="seg" role="group" aria-label="Time shown">{show(true, "Since 2014")}{show(false, "Last 24 hours")}</div>
      </div>
      <Work points={points} years={years} none={points.length > 1 ? null : years ? why(past, false) : none} label={`Mining difficulty${years ? " since 2014" : ", block by block"}`} />
      <p className="src more"><Since id="asics" on /> · <Since id="randomx" on /></p>
    </section>
  );
});

const GRAIN: Record<number, string> = { 1: "one payment", 2: "two payments", 5: "five payments", 10: "ten payments" };

/** `last`: the newest block on the page. What is known of a newer one waits for it. */
const Cost = React.memo(function Cost({ fees, last, floors, price, priced }: { fees: Held<FeeRow[]>; last: number; floors: readonly number[]; price: number | null; priced: number | null }) {
  const rows = React.useMemo(() => (fees.value ?? []).filter((r) => r.h <= last).slice(-NAMED), [fees.value, last]);
  const n = React.useMemo(() => (rows.length ? LEVELS.map((_, i) => rows.reduce((s, r) => s + r.n[i], 0)) : NOTHING), [rows]);
  const tx = rows.reduce((s, r) => s + r.tx, 0), bytes = tx ? rows.reduce((s, r) => s + r.bytes, 0) / tx : null;
  const level = floors.length === LEVELS.length ? floors : rows.length ? rows[rows.length - 1].floor : [];
  const xmr = bytes && level.length ? (bytes * level[0]) / 1e12 : null, grain = n.length ? grainOf(n) : 10, end = rows.length ? rows[rows.length - 1].h : last;
  return (
    <section className="b two2">
      <div>
        <h2 className="t">What a payment <em>costs</em></h2>
        <div className="big">{xmr !== null && price !== null ? cents(xmr * price) : DASH}</div>
        <p className="mut lead">
          A payment of {bytes ? nf(bytes) : DASH} bytes, the average of {last - end > BEHIND ? `${many(rows.length, "block")} up to #${nf(end)}` : `the last ${rows.length ? many(rows.length, "block") : "blocks"}`}, at the lowest fee{tx && n[0] * 2 > tx ? ", which is what most of them pay" : ""}. One grain is {GRAIN[grain] ?? many(grain, "payment")}.
        </p>
        <p className="src more">{xmr === null ? DASH : coin(xmr)} XMR, at {price === null ? DASH : dollars(price)} for one. Price: CoinGecko{priced ? `, ${at(priced)}` : ""}{fees.value && fees.silent ? `. Fees last read at ${at(fees.at)}` : ""}</p>
      </div>
      <div>
        <Fees n={n} none={why(fees, n.length > 0)} label={`Payments by the fee they paid: ${LEVELS.map(([name], i) => `${name} ${n.length ? nf(n[i]) : DASH}`).join(", ")}`} />
        <ul className="levels">
          {LEVELS.map(([name], i) => <li key={name}><b>{name}</b><span>{many(n.length ? n[i] : null, "payment")}</span><span className="low">{level.length ? nano(level[i]) : DASH} nXMR a byte or more</span></li>)}
        </ul>
      </div>
    </section>
  );
});

const Open = React.memo(function Open({ nodes, failed }: { nodes: { counts: { seen: number; reachable: number; excluded: number }; split: { clear: number; tor: number; i2p: number }; sampledAt: string | null; partial: boolean } | null; failed: boolean }) {
  const s = nodes?.split, c = nodes?.counts, read = Date.parse(nodes?.sampledAt ?? "");
  const discs: [string, number | null, string][] = [["Open internet", s ? s.clear : null, "#7FC4FF"], ["Tor", s ? s.tor : null, "#B99BFF"]];
  if (s?.i2p) discs.push(["I2P", s.i2p, "#8CFFB8"]);
  const fig = (v: number | null | undefined, t: string) => <li key={t}><b>{v == null ? DASH : nf(v)}</b><span>{t}</span></li>;
  return (
    <section className="b two2 rev">
      <div className="cens" role="img" aria-label={`${many(c ? c.seen : null, "public node")}: ${discs.map(([t, n]) => `${t} ${n === null ? DASH : nf(n)}`).join(", ")}`}
        style={{ gridTemplateColumns: discs.map(([, n]) => `minmax(64px, ${n ? Math.sqrt(n).toFixed(2) : 1}fr)`).join(" ") }}>
        {discs.map(([t, n, hue]) => (n ? <Disc key={t} n={n} hue={hue} /> : <p key={t} className="sun nil">{n === 0 ? null : <><b>{DASH}</b> {failed ? "The list does not answer right now." : "Not read yet."}</>}</p>))}
        {discs.map(([t, n]) => <p key={t + "n"} className="of">{t}, {n === null ? DASH : nf(n)}</p>)}
      </div>
      <div>
        <h2 className="t">Nodes that <em>open their door</em></h2>
        <p className="mut lead">These run in public, so a wallet can use them. Most nodes never show up on such a list, so this is not the size of the network.</p>
        <ul className="figs2">
          {fig(c?.reachable, "answered when asked")}{fig(c && c.seen - c.reachable, "did not")}{fig(s?.clear, "on the open internet")}{fig(s?.tor, "behind Tor")}{s?.i2p ? fig(s.i2p, "in I2P") : null}
        </ul>
        <p className="src more">
          List: <Out href={LIST}>monero.fail</Out>, read {read ? `${dmy(read)}, ${at(read)}` : DASH}
          {nodes?.partial && !(nodes.split.clear && nodes.split.tor) ? ". A part of the list was missing" : ""}{c?.excluded ? `. ${nf(c.excluded)} of its lines could not be read` : ""}
        </p>
      </div>
    </section>
  );
});

const Latest = React.memo(function Latest({ day, names }: { day: readonly Blk[]; names: Names | null }) {
  const [rows, calm] = useCalm(day.slice(-LATEST).reverse());
  return (
    <section className="b">
      <div className="sh"><div><h2 className="t">The latest <em>blocks</em></h2></div><a className="btn" href={R.LIVE_MEMPOOL}>Open the Mempool page →</a></div>
      <div className="tw" data-wide {...calm}>
        <table className="tb1">
          <thead><tr><th scope="col">Block</th><th scope="col">Hash</th><th scope="col" className="r">Payments</th><th scope="col" className="r">Size</th><th scope="col" className="r">Reward</th><th scope="col">Found by</th><th scope="col" className="r">Time, UTC</th></tr></thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.h}>
                <td className="num"><a href={`${R.LIVE_MEMPOOL}?block=${b.h}`}>{nf(b.h)}</a></td>
                <td className="num low">{b.hash ? cut(b.hash, 8, 6) : DASH}</td>
                <td className="num r">{nf(b.tx)}</td>
                <td className="num r">{size(b.size)}</td>
                <td className="num r">{b.reward.toFixed(4)} XMR</td>
                <td>{names ? <Finder found={foundBy(names, b.h, b.hash)} /> : DASH}</td>
                <td className="num r">{hm(b.t * 1e3)}</td>
              </tr>
            ))}
            {rows.length ? null : <tr>{Array.from({ length: 7 }, (_, i) => <td key={i} className={i > 1 && i !== 5 ? "num r" : "num"}>{DASH}</td>)}</tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
});

function Node({ live }: { live: MoneroLive }) {
  const net = answered(live), is = (v: string) => (net && v ? v : DASH);
  const lines = [
    ["Network", is([live.nettype, live.majorVersion ? `protocol version ${live.majorVersion}` : "", live.version ? `software ${live.version}` : ""].filter(Boolean).join(", "))],
    ["Synchronised", is(live.synchronized ? "yes" : "no")],
    ["Block size, free and most", is(live.blockWeightLimit ? `${limit(live.blockWeightMedian)} and ${limit(live.blockWeightLimit)}` : "")],
    ["Blocks beside the chain", is(tells(live) ? nf(live.altBlocksCount) : "this node does not say")],
    ["RandomX key", is(cut(live.randomxSeedHash, 12, 7))],
    ["Its clock, by the last blocks", is(live.adjustedTime ? at(live.adjustedTime * 1e3) : "")],
  ];
  return (
    <section className="b">
      <div className="card pad nodecard">
        <div>
          <h2 className="t">The node this page reads</h2>
          <p className="mut">The figures of the chain come from one node at a time. When it stops answering, the site asks the next one. When none does, the last figures stay, and the page says that they are old.</p>
          <p className="mut">The site’s own node, with its peers and its own view of the network, comes with V8.</p>
        </div>
        <dl>{lines.map(([t, d]) => <React.Fragment key={t}><dt>{t}</dt><dd>{d}</dd></React.Fragment>)}</dl>
      </div>
    </section>
  );
}
