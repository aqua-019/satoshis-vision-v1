/** Auction shows who gets into the next block, how long the others wait, and what each fee costs. Ported from docs/v7-mockups/pages/src/sims/96-auction.js. */
import "./page.css";
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { getJSON } from "@/data/http";
import { useStage } from "@/stage";
import { dmy } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { simAddress } from "../list";
import { Choice, Part, Slider, Source, WorkedOut, nf } from "../parts";
import { FREE, room } from "../stressnet/rules";
import { order, payment, rule } from "./facts";
import { THEN, card, come, free, hall, part, read, time, usd, xmr, type Blocks } from "./hall";

import.meta.glob("./stills/index.ts", { eager: true });

const PAY = ["Slow", "Normal", "Fast", "Fastest"], COLORS = ["#8FB4FF", "#6BE3B4", "#FFC46B", "#FF6B7F"];
const date = (day: string, year = true) => dmy(Date.parse(day), year);
const and = (list: readonly string[]) => list.join(", ").replace(/, ([^,]*)$/, " and $1");
/** For the scene: how many there are of the highest fee, with the next one, and so on. */
const heap = (of: readonly number[]) => [3, 2, 1, 0].map((l) => of.slice(l).reduce((a, b) => a + b, 0));

/** What the site's own server says of the last blocks, the fees and the price. Each that it says nothing of is as it was on 26 Dec 2026, and `days` says so. */
function useReadings() {
  const { feeTiers, price, status } = useMoneroLive(), [blocks, put] = React.useState<Blocks>(THEN);
  React.useEffect(() => {
    const off = new AbortController();
    getJSON("/api/feeds?src=blockfees", { signal: off.signal }).then((raw) => { const is = read(raw, Date.now()); if (is) put(is); });
    return () => off.abort();
  }, []);
  // four of them, each higher than the one before
  const tiers = feeTiers.length === 4 && feeTiers.every((f, i) => f > (feeTiers[i - 1] ?? 0)) ? feeTiers.join() : "", priced = hasData(status.market) && price > 0;
  const fee = React.useMemo(() => (tiers ? tiers.split(",").map((f) => +f / 1e12) : THEN.fee), [tiers]);
  return {
    blocks, fee, price: priced ? price : THEN.price,
    days: [[blocks.day, blocks.of === 1 ? "the last block" : `the last ${blocks.of} blocks`], [tiers ? null : THEN.day, "the four fees"], [priced ? null : THEN.day, "the price"]] as const,
  };
}

export default function Auction() {
  const { blocks, fee, price, days } = useReadings(), { now, day, of, taken, mix } = blocks;
  const [{ at, pay }, put] = React.useState({ at: 0, pay: 0 }), set = useStage(), still = useStill();
  const n = come(at, now), halls = React.useMemo(() => PAY.map((_, l) => hall(n, l, blocks, fee)), [n, blocks, fee]), is = halls[pay];
  // the still picture shows the hall of that day. As many as today may be a few more or fewer, but not half as many more
  const past = at > 0 || pay > 0 || Math.abs(n / THEN.now - 1) > 0.5;
  const cost = (l: number) => { const x = payment.bytes * fee[l]; return [xmr(x), usd(x * price)]; }, [says, why] = card(is, nf);
  React.useEffect(() => {
    const [s0, s1, s2, s3] = heap(is.sit), [w0, w1, w2, w3] = heap(is.out);
    set({ s0, s1, s2, s3, w0, w1, w2, w3, room: Math.max(is.seats, is.sits), me: is.me, mq: is.mq, pay });
  });
  const kb = taken / 1000, always = nf(FREE / 1000), M = free(blocks), top = room(fee[3], M) / M - 1;
  // what the last blocks took does not tell how many waited outside. Where they were as good as full, the page says so
  const quiet = taken < FREE / 2, full = taken >= 0.95 * FREE, more = taken > FREE;

  return (
    <Frame
      id="auction" scene={() => import("./scene")} title={<>Who gets <em>a seat?</em></>} wide={8} card={372} past={past} aloud={false}
      over={
        <>
          <Label at="wall" y={-1.18} style={{ color: "#E8DCFF" }}>the room: {nf(is.kb)} kB{is.waits ? <span>{is.waits === 1 ? "1 waits" : `${nf(is.waits)} wait`} outside</span> : null}</Label>
          {still && past ? null : <Label at="you" x={-0.5} y={-1} style={{ textAlign: "center", fontSize: 15, color: "#fff" }}>you</Label>}
        </>
      }
      say={
        <>
          <b>{says}</b>
          <p>{why}</p>
          {still && past ? <p>The picture stands still and shows {THEN.now} payments, all of them inside.</p> : null}
        </>
      }
      score={<>Your fee <b>{cost(pay)[0]}</b> XMR, {cost(pay)[1]}{is.wait === 1 ? null : <> · {is.wait === null ? <b>more than 5 days</b> : <>about <b>{time(is.wait)}</b></>}</>}</>}
      dock={
        <>
          <Slider label="Payments for this block" min={0} max={100} at={at} says={at ? nf(n) : `${nf(n)}${day ? ` on ${date(day, false)}` : ", as today"}`} move={(to) => put((s) => ({ ...s, at: to }))} />
          <Choice label="What you pay" list={PAY} at={pay} pick={(i) => put((s) => ({ ...s, pay: i }))} />
        </>
      }
    >
      <Part
        title={<>How long <em>you wait</em></>}
        text={`${
          halls.every((x) => x.wait === 1 && !x.waits)
            ? `${quiet ? "It is as quiet as this, and everybody gets into the next block" : at ? "So many fit in, and everybody gets into the next block" : "As many come as went into the last blocks, so everybody gets into the next one"}. Let more payments come and see who waits.`
            : "A rush of one hour, and you come after 20 minutes of it. A square is a block, and the full one is yours. The table does not count that the room grows when the crowd stays."
        } The highest fee per byte is seated first, and of two equal ones the older.`}
        side={<WorkedOut />}
      >
        {halls.map(({ wait }, l) => <Row key={PAY[l]} l={l} on={l === pay} wait={wait} cost={cost(l)} />)}
        <p style={{ maxWidth: "80ch", marginTop: 10, fontSize: 14, color: "var(--mut)" }}>
          {[...new Set(days.map(([d]) => d))].map((d) => `${d ? `From ${date(d)}` : "Read today"}: ${and(days.filter((x) => x[0] === d).map((x) => x[1]))}. `)}
          An ordinary payment has {nf(blocks.by)} bytes, so {nf(is.seats)} fit into {nf(M / 1000)} kB{M > FREE ? ", about as much as the last blocks took on average" : ""}. Yours has one input and two outputs, and that makes {nf(payment.bytes)}.
        </p>
      </Part>
      <Part
        title={<>The room <em>can grow</em></>}
        side={
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 22px" }}>
            <Source of={rule}>The rule in the code</Source><Source of={order}>Who comes first</Source><Source of={payment}>Your payment</Source>
          </div>
        }
      >
        <div className="three">
          <div>
            <b className="fig">{kb < 0.5 ? "under 1" : nf(kb)} kB</b>
            <p>
              So much {more ? "" : `of the ${always} kB `}was taken on average in {of === 1 ? "the last block" : day ? `the ${of} blocks up to ${date(day)}` : `the last ${of} blocks`}.{" "}
              {quiet ? "Most of the time nobody has to bid" : !full ? "On average the blocks were not full" : more ? `That is more than the ${always} kB that always cost the miner nothing` : "That is as good as full"}, and {part(mix[0])} chose the lowest fee.
              {full ? " How many waited outside, a block does not say." : null}
            </p>
          </div>
          <div>
            <b>A high bid adds a seat</b>
            <p>
              A miner may make the block larger, but it costs him part of his reward. A high fee makes up for it. The highest one is enough for{" "}
              {top >= 1 ? "twice the room" : top >= 0.01 ? `a room that is ${nf(top * 100)}% larger` : "hardly any more room"}.
            </p>
          </div>
          <div>
            <b>It follows the crowd</b>
            <p>If the crowd stays, the room grows with it, block by block. When it leaves, the room shrinks again. <a href={simAddress("stressnet")}>Wind tunnel</a></p>
          </div>
        </div>
      </Part>
    </Frame>
  );
}

/** How long one of the four fees waits: a square for each block, and the last one is yours. Of a long wait only so many are drawn as stand in a line, and in two on a phone. */
function Row({ l, on, wait, cost: [coins, money] }: { l: number; on: boolean; wait: number | null; cost: readonly string[] }) {
  const most = typeof window !== "undefined" && window.innerWidth < 700 ? 22 : 40, more = wait === null || wait > most;
  return (
    <div className={on ? "aurow on" : "aurow"} style={{ "--c": COLORS[l] } as React.CSSProperties}>
      <div><b>{PAY[l]}</b><span>{coins} XMR, {money}</span></div>
      <div className="sq" aria-hidden="true">
        {Array.from({ length: (more ? most : wait) - 1 }, (_, k) => <i key={k} />)}
        {more ? <em style={{ marginRight: 8 }}>and {wait === null ? "" : `${nf(wait - most)} `}more</em> : null}
        {wait === null ? null : <i className="me" />}
      </div>
      <div className="w">{wait === 1 ? "the next block" : wait === null ? "not in sight" : `${nf(wait)} blocks`}<span>{wait === null ? "more than 5 days" : `about ${time(wait)}`}</span></div>
    </div>
  );
}
