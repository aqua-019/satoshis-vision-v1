/**
 * moneromempool/Strata.tsx — the pool minute by minute, by fee tier, as this site's recorder
 * read it (MM-5, XMRIRISH-20261223-37). `past.ts` decides every shape and every word. On its
 * ground stands how long the transaction that was tracked last has been there (MM-5b).
 *
 * TWO MEASURES, AND THE CELL SAYS SO. What is recorded is bytes. The median, and what this page
 * reads now, are weight: the node's list gives a pending transaction no size in bytes.
 */

import * as React from "react";
import { DASH, TIER_LABELS, fI, fKB, pendingWeight, type BlockRecRow, type RecordFeed } from "./model";
import { SPANS, acrossOf, blocksWithin, clockTicks, fHM, pastGaps, px, roomFor, stayOf, stayWords, strataArt, strataEnd, strataNote, strataOf, strataTop, stratumAt, stratumId, stratumWords, untilOf, type Stratum } from "./past";
import { seenAt } from "./track";
import { Tier } from "./bits";
import { Head, Plot, Switch, Word, type Draw } from "./Plot";
import type { Facts } from "./Sheet";

/** Room for the heights above it, and for the times under it, px. */
const Y0 = 22;
const UNDER = 22;
const EDGE = 5;
/** What this page reads now stands at the right edge, half in the past and half out of it. */
const DOT = 4;
/** A mark on the clock every quarter of an hour, or every hour. */
const TICK_S = { "1 h": 900, "6 h": 3_600 } as const;
type Span = keyof typeof TICK_S;
const NONE: readonly Stratum[] = [];

/** The transaction that was tracked last: its number, since when it was there, and until when. A new object only when one of them is another. */
function useStay(f: Facts, record: RecordFeed<BlockRecRow> | null) {
  const { latest: t, look } = f.follow;
  const got = (t && look.asked.get(t.id)?.got) ?? null;
  const h = t?.height ?? null;
  const mined = h === null ? null : (f.blocks.find((b) => b.height === h) ?? record?.rows.get(h) ?? look.blocks.get(h))?.timestamp ?? null;
  const until = t && untilOf(t, got, mined, f.held || f.unlisted ? (f.reads.queue.last?.at ?? 0) : null);
  const seen = t && seenAt(t, got && typeof got === "object" ? got.received : null, f.reads.first);
  const [n, at, longer, to, how] = [t?.n ?? 0, until === undefined ? null : (seen?.at ?? null), seen?.longer === true, until?.t, until?.how];
  return React.useMemo(() => ({ n, seen: { at, longer }, until: to === undefined || how === undefined ? null : { t: to, how } }), [n, at, longer, to, how]);
}

/** `near`: what tells the page that the cell is near the screen. The page reads the record, for this cell and for the pool's list. */
export function Strata({ f, record, near }: { f: Facts; record: RecordFeed<BlockRecRow> | null; near: React.RefObject<HTMLElement> }) {
  const id = React.useId();
  const { last, ok } = f.reads.minutes;
  const stay = useStay(f, record);
  const [span, setSpan] = React.useState<Span>("1 h");
  const [on, setOn] = React.useState<string | null>(null);
  const { answer, median, blocks } = f;
  const s = SPANS.find((x) => x.name === span)?.s ?? 0;
  const end = last ? strataEnd(last, f.now) : 0;
  const parts = React.useMemo(() => (last ? strataOf(last, end, s) : NONE), [last, end, s]);
  const any = parts.some((p) => p.m);
  const own = React.useMemo(() => answer && pendingWeight(answer), [answer]);
  const top = strataTop(parts, median, own);
  // whatever the width, there is a line or there is none
  const lined = any && stayOf(stay.n, stay.seen, stay.until, end, s, 100) !== null;

  const draw = React.useCallback<Draw>(
    (w, h) => {
      const y1 = h - UNDER;
      const art = strataArt(parts, end, s, top, { x0: 0, x1: w, y0: Y0, y1 });
      const { x, y } = art;
      const lines = blocksWithin(blocks, record?.rows.values() ?? [], end - s, end);
      const named = roomFor(lines.map((b) => x(b.t)), 40, w - 34);
      const lip = median === null ? "" : `median ${fKB(median)} KB`;
      // its words stand right over the ground, and where the median's stand as low, beside them
      const way = stayOf(stay.n, stay.seen, stay.until, end, s, w, lip && y(median as number) > y1 - 23 ? EDGE + lip.length * 7.2 + 16 : EDGE);
      return (
        <>
          <svg width={w} height={h} aria-hidden="true">
            {/* a block that came in a gap keeps the end of its line that stands over it. Six hours of them are a fence, so there they are fainter */}
            <path className="mm-hair" strokeOpacity={span === "6 h" ? 0.5 : undefined} d={lines.map((b) => `M${px(x(b.t))} ${Y0 - 4}V${stratumAt(parts, b.t)?.m ? y1 : Y0}`).join("")} />
            {art.tiers.map((d, i) => (
              <path key={i} data-tier={3 - i} data-mm-band={TIER_LABELS[i]} d={d} />
            ))}
            <path className="mm-edge" d={art.edge} />
            {median === null ? null : <path className="mm-dash" d={pastGaps(art.gaps, 0, w, y(median))} />}
            {own === null ? null : <circle className="mm-own" data-mm-own={own} cx={w - DOT} cy={px(y(own))} r={DOT - 0.5} />}
            {way ? (
              <path
                className="mm-stay"
                data-mm-stay={stay.n}
                d={`M${px(way.x0)} ${y1 + 2}H${px(way.x1)}${[way.from && way.x0, way.to && way.x1].map((at) => (at === false ? "" : `M${px(at)} ${y1 - 3}V${y1 + 5}`)).join("")}`}
              />
            ) : null}
          </svg>
          {art.gaps.map((g) => (
            <i key={g.x} className="mm-gap" data-mm-gap="" style={{ left: g.x, width: g.w, top: Y0, bottom: UNDER }} />
          ))}
          {lines.map((b, i) => (named[i] ? <Word key={b.height} left={x(b.t) + 2} top={2}>·{String(b.height).slice(-3)}</Word> : null))}
          <Word left={EDGE} top={Y0 + 1} over>{fI(top / 1000)} KB</Word>
          {median === null ? null : <Word left={EDGE} top={y(median) - 18} over>{lip}</Word>}
          {way && way.left !== null ? <Word left={way.left} bottom={UNDER + 5} over>{way.words}</Word> : null}
          {clockTicks(end - s, end, TICK_S[span]).map((t) => (x(t) < 22 || x(t) > w - 54 ? null : <Word key={t} left={x(t)} bottom={3} mid>{fHM(t)}</Word>))}
          <Word right={EDGE} bottom={3}>now</Word>
        </>
      );
    },
    [parts, top, median, own, blocks, record, end, s, span, stay],
  );
  const at = parts.find((p) => stratumId(p) === on) ?? null;
  const mark = React.useCallback<Draw>((w) => (at ? <i className="mm-here" style={{ left: acrossOf(at.from, end, s) * w, width: Math.max(1, ((at.to - at.from) / s) * w), top: Y0, bottom: UNDER }} /> : null), [at, end, s]);

  const newest = [...parts].reverse().find((p) => p.m) ?? null;
  const told = at ?? newest;
  const words = told && stratumWords(told);
  const none = any ? undefined : ok ? "nothing recorded in this time" : ok === null ? "reading the record" : "the record does not answer";
  const say = (key: string) => {
    const p = parts.find((q) => stratumId(q) === key);
    if (!p) return "";
    const { head, tiers } = stratumWords(p);
    return p.m ? `${head} · ${TIER_LABELS.map((t, i) => `${t} ${tiers[i]}`).join(" · ")}` : head;
  };
  return (
    <section className="mm-cell mm-c mm-strata" aria-labelledby={id} data-mm-strata={none ? "none" : "ok"}>
      <i className="mm-near" ref={near} aria-hidden="true" />
      <Head id={id} title="fee strata" src={["recorded"]} gloss="pending bytes by fee tier, minute by minute" note={any ? strataNote(parts, end, ok === false) : ""}>
        <Switch label="How far back" name="span" all={["1 h", "6 h"] as const} on={span} set={setSpan} />
      </Head>
      <Plot
        name="strata"
        label={none ? "Fee strata" : `Fee strata: pending bytes by fee tier over the last ${span === "1 h" ? "hour" : "six hours"}.${newest ? ` Newest: ${stratumWords(newest).head}` : ""}${lined ? `. ${stayWords(stay.n, { ...stay.seen, at: stay.seen.at as number }, stay.until)}` : ""}`}
        ids={parts.map(stratumId)}
        latest
        words={say}
        part={(x, _, w) => {
          const p = stratumAt(parts, end - s + (x / w) * s);
          return p && stratumId(p);
        }}
        on={on}
        setOn={setOn}
        hint={null}
        none={none}
        draw={draw}
        mark={mark}
      />
      <p className="mm-ro" data-mm-point="strata">
        {words?.head ?? DASH}
      </p>
      <ul className="mm-ks" aria-label="By fee tier in that minute">
        {TIER_LABELS.map((t, i) => (
          <li key={t}>
            <Tier tier={t} /> <span data-mm-k={t}>{words?.tiers[i] ?? DASH}</span>
          </li>
        ))}
      </ul>
      <p className="mm-am" data-mm-k="own">
        <b className="mm-voice">{own === null ? DASH : fKB(own)} KB</b> pending{f.held ? "" : " now"}, by weight{own === null || none ? "" : ": the dot"}
        {lined ? ` · tracked ${stay.n}: the line` : ""}
        {f.sums && ` · ${f.sums}`}
      </p>
      <p className="mm-gl">
        The record is in bytes, the median and the dot in weight. The fastest tier lies lowest, because it is mined first. Each thin line is a block, by its miner's clock. Times are UTC.
      </p>
    </section>
  );
}
