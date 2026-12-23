/**
 * moneromempool/Strata.tsx — the pool minute by minute, by fee tier, as this site's recorder
 * read it (MM-5, XMRIRISH-20261223-37). `past.ts` decides every shape and every word.
 *
 * TWO MEASURES, AND THE CELL SAYS SO. What is recorded is bytes. The median, and what this page
 * reads now, are weight: the node's list gives a pending transaction no size in bytes.
 */

import * as React from "react";
import { DASH, TIER_LABELS, fI, fKB, pendingWeight, type BlockRecRow, type RecordFeed } from "./model";
import { SPANS, acrossOf, blocksWithin, clockTicks, fHM, pastGaps, px, roomFor, strataArt, strataEnd, strataNote, strataOf, strataTop, stratumAt, stratumId, stratumWords, type Stratum } from "./past";
import { usePoolPast } from "./reads";
import { Tier } from "./bits";
import { Head, Plot, Switch, Word, useSeen, type Draw } from "./Plot";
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

export function Strata({ f, record }: { f: Facts; record: RecordFeed<BlockRecRow> | null }) {
  const id = React.useId();
  const [near, isNear] = useSeen<HTMLElement>();
  const { last, ok } = usePoolPast(isNear);
  const [span, setSpan] = React.useState<Span>("1 h");
  const [on, setOn] = React.useState<string | null>(null);
  const { answer, median, blocks } = f;
  const s = SPANS.find((x) => x.name === span)?.s ?? 0;
  const end = last ? strataEnd(last, f.now) : 0;
  const parts = React.useMemo(() => (last ? strataOf(last, end, s) : NONE), [last, end, s]);
  const any = parts.some((p) => p.m);
  const own = React.useMemo(() => answer && pendingWeight(answer), [answer]);
  const top = strataTop(parts, median, own);

  const draw = React.useCallback<Draw>(
    (w, h) => {
      const y1 = h - UNDER;
      const art = strataArt(parts, end, s, top, { x0: 0, x1: w, y0: Y0, y1 });
      const { x, y } = art;
      const lines = blocksWithin(blocks, record?.rows.values() ?? [], end - s, end);
      const named = roomFor(lines.map((b) => x(b.t)), 40, w - 34);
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
          </svg>
          {art.gaps.map((g) => (
            <i key={g.x} className="mm-gap" data-mm-gap="" style={{ left: g.x, width: g.w, top: Y0, bottom: UNDER }} />
          ))}
          {lines.map((b, i) => (named[i] ? <Word key={b.height} left={x(b.t) + 2} top={2}>·{String(b.height).slice(-3)}</Word> : null))}
          <Word left={EDGE} top={Y0 + 1} over>{fI(top / 1000)} KB</Word>
          {median === null ? null : <Word left={EDGE} top={y(median) - 18} over>median {fKB(median)} KB</Word>}
          {clockTicks(end - s, end, TICK_S[span]).map((t) => (x(t) < 22 || x(t) > w - 54 ? null : <Word key={t} left={x(t)} bottom={3} mid>{fHM(t)}</Word>))}
          <Word right={EDGE} bottom={3}>now</Word>
        </>
      );
    },
    [parts, top, median, own, blocks, record, end, s, span],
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
        label={none ? "Fee strata" : `Fee strata: pending bytes by fee tier over the last ${span === "1 h" ? "hour" : "six hours"}.${newest ? ` Newest: ${stratumWords(newest).head}` : ""}`}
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
        {f.sums && ` · ${f.sums}`}
      </p>
      <p className="mm-gl">
        The record is in bytes, the median and the dot in weight. The fastest tier lies lowest, because it is mined first. Each thin line is a block, by its miner's clock. Times are UTC.
      </p>
    </section>
  );
}
