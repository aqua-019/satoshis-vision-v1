/**
 * moneromempool/InspNext.tsx — a projected block in the inspector (MM-4, XMRIRISH-20261222-36).
 *
 * EVERY FIGURE IS THE MODEL'S OWN (`blocks[n]` of the queue answer), also when the list is
 * cut: the rows it holds are fewer then, and adding them up would say less than there is.
 * Only the two pictures are made of rows.
 */

import * as React from "react";
import { DASH, FORECAST_BLOCKS, NO_MODEL_WORDS, UNAVAILABLE_WORDS, blockName, fI, fKB, type QueueAnswer } from "./model";
import { costOf, fFee } from "./list";
import { blockSeat, curveMarks, curveScale, curveSteps, fExact, fieldTiles, nextFacts, tileWords } from "./insp";
import { plural } from "./track";
import { Picture, Tier } from "./bits";
import { Note, Row, Rows, Sheet, type Facts } from "./Sheet";

const ORDINAL = ["", "1st", "2nd", "3rd"];
/** Room for the words `12.3 KB of room left` in the tile field, as a share of its width. */
const ROOM = 0.3;

/** The rate by depth, highest first from the right, on a log scale. A picture only: its words are in the rows above it. */
function Curve({ answer, n, tracked }: { answer: QueueAnswer; n: number; tracked: { has(id: string): boolean } }) {
  const art = React.useMemo(() => {
    const facts = nextFacts(answer, n);
    const model = answer.model;
    const scale = facts && curveScale(facts.rows, answer.tiers);
    if (!facts || !model || !scale) return null;
    const wide = Math.max(model.medianWeight, facts.block.weight);
    return {
      steps: curveSteps(facts.rows, wide, scale),
      marks: curveMarks(answer.tiers, scale),
      // thirds of the median, as in the mockup
      ticks: [0, 1, 2, 3].map((k) => ({ x: 1 - (k * model.medianWeight) / 3 / wide, words: `${Math.round((k * model.medianWeight) / 3000)}${k === 3 ? " KB" : ""}` })),
    };
  }, [answer, n]);
  if (!art) return null;
  return (
    <div className="mm-cv" data-mm-curve={art.steps.length} role="img" aria-label="Fee curve: the rate of each transaction on a log scale, by its depth into the block. Right is mined first">
      <div>
        {art.steps.map((s) => (
          <i key={s.id} data-tier={s.rank ?? "none"} data-tracked={tracked.has(s.id) ? 1 : undefined} style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, "--w": `${s.w * 100}%`, height: `${s.h * 100}%` } as React.CSSProperties} />
        ))}
        {art.marks.map((m) => (
          <span key={m.words} className="mm-cy" style={{ bottom: `${m.y * 100}%` }}>
            <span>{m.words}</span>
          </span>
        ))}
        {art.ticks.map((t, i) => (
          <span key={i} className="mm-cx" data-at={i} style={{ left: `${t.x * 100}%` }}>
            <span>{t.words}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function InspNext({ n, f, titleId, onClose }: { n: number; f: Facts; titleId: string; onClose: (() => void) | null }) {
  const { answer, unlisted, note, newest, refS, price, shape, follow, onOpen } = f;
  const { lane, tracks } = follow;
  const facts = React.useMemo(() => answer && nextFacts(answer, n), [answer, n]);
  const model = answer?.model ?? null;
  const tracked = React.useMemo(() => new Set(tracks.map((t) => t.id)), [tracks]);

  /* the field stands still while somebody is in it */
  const [inside, setInside] = React.useState(false);
  if (inside && !facts) setInside(false);
  const drawn = React.useRef(answer);
  if (!inside || !drawn.current?.model) drawn.current = answer;
  const still = drawn.current;
  const field = React.useMemo(() => {
    const at = still && nextFacts(still, n);
    if (!at || !still.model) return null;
    const full = Math.max(still.model.medianWeight, at.block.weight);
    const tiles = fieldTiles(at.rows, full);
    const room = tiles.length ? Math.min(...tiles.map((t) => t.x)) : 1;
    // on a cut list the free place is also that of the transactions which are not listed
    const left = at.rows.length < at.block.txCount ? 0 : still.model.medianWeight - at.block.weight;
    return { ...at, tiles, room: room >= ROOM && left > 0 ? left : 0 };
  }, [still, n]);

  const title = n === 1 ? "Next block" : `Projected block +${n}`;
  const words = !answer ? unlisted : !facts ? NO_MODEL_WORDS : "";
  const at = newest === null ? "" : `#${fI(newest + n)}`;
  const b = facts?.block;
  const full = b ? b.txCount > 0 : false;
  const listed = facts?.rows.length ?? 0;
  const seats = facts ? lane.flatMap((t) => (facts.rows.some((r) => r.txid === t.id) ? [`${t.n} · ${blockSeat(facts, t.id)}`] : [])) : [];
  const elsewhere = lane.length - seats.length;

  return (
    <Sheet
      kind={n === 1 ? "next block" : "projected block"}
      src="model"
      state={n === 1 ? "fee-sorted" : blockName(n)}
      titleId={titleId}
      title={
        <>
          {title}
          {at ? <span className="mm-voice"> {at}</span> : null}
        </>
      }
      onClose={onClose}
    >
      {words ? (
        <p className="mm-box" data-mm-i="words">
          {words}
        </p>
      ) : null}
      {facts && b && model ? (
        <>
          <p className="mm-sl" data-mm-i="line">
            <span>{full ? `${ORDINAL[n] ?? `${n}th`} in line${refS === null ? "" : ` · about ${Math.max(1, Math.round((n * refS) / 60))} min out`}` : "nothing queued this deep · mined now it would carry only its coinbase"}</span>
            <span>{plural(facts.queued, "projected block")}</span>
          </p>
          {note ? (
            <p className="mm-note" data-mm-i="note">
              {note}
            </p>
          ) : null}
          <Rows>
            <Row k="median" label="median rate">
              {b.median === null ? DASH : <span className="mm-d">{fI(b.median)} pcn/wt</span>}
              <Note>{b.median === null ? (full ? "" : "no fee market right now") : `your ${shape.name} pays ${costOf(b.median, shape.weight, price)}`}</Note>
            </Row>
            <Row k="span" label="fee span">
              {facts.span}
              {facts.span === DASH ? null : " pcn/wt"}
            </Row>
            <Row k="fees" label="total fees">
              <span className="mm-d">{fFee(b.fees)} XMR</span>
              {model.baseReward === null ? null : (
                <Note>
                  {full
                    ? `+${((100 * b.fees) / model.baseReward).toFixed(2)} % on the ${fExact(model.baseReward)} XMR tail reward`
                    : `the reward is the ${fExact(model.baseReward)} XMR tail alone`}
                </Note>
              )}
            </Row>
            <Row k="txs" label="transactions">
              {fI(b.txCount)} of {fI(answer?.total ?? 0)} pending
            </Row>
            <Row k="weight" label="weight">
              <span className="mm-wb" aria-hidden="true">
                <i style={{ width: `${Math.min(100, (100 * b.weight) / model.medianWeight).toFixed(1)}%` }} />
              </span>
              {fKB(b.weight)} KB
              <Note>
                {Math.round((100 * b.weight) / model.medianWeight)} % of the {fKB(model.medianWeight)} KB median
              </Note>
            </Row>
            <Row k="tracked" label="tracked">
              {seats.length ? seats.map((s) => <span key={s} className="mm-ln">{s}</span>) : lane.length ? "none in this block" : "nothing is tracked"}
              {seats.length && elsewhere ? <span className="mm-ln">{fI(elsewhere)} elsewhere</span> : null}
            </Row>
            <Row k="behind" label="behind it">
              {facts.behind.txs ? `${fI(facts.behind.txs)} tx wait deeper` : "nothing waits deeper"}
              {facts.behind.txs ? <Note>{fKB(facts.behind.weight)} KB</Note> : null}
            </Row>
          </Rows>
          {listed < b.txCount ? (
            <p className="mm-why" data-mm-i="part">
              {listed ? `Drawn below: the ${fI(listed)} of its ${fI(b.txCount)} transactions that are listed.` : `None of its ${fI(b.txCount)} transactions is listed, so none can be drawn.`}
            </p>
          ) : null}
          {listed ? (
            <>
              <h3>fee curve · rate by depth into the block · right is mined first</h3>
              <Curve answer={answer as QueueAnswer} n={n} tracked={tracked} />
            </>
          ) : null}
        </>
      ) : null}
      {facts && field && (field.tiles.length || inside) ? (
        <>
          <h3>block field · one tile per transaction · area = weight</h3>
          <div
            className="mm-tfw"
            onPointerEnter={(e) => {
              if (e.pointerType !== "touch") setInside(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== "touch" && !e.currentTarget.contains(document.activeElement)) setInside(false);
            }}
            onFocus={() => setInside(true)}
            onBlur={() => setInside(false)}
          >
            <Picture
              name="tiles"
              className="mm-tf"
              label={`Block field: ${plural(field.tiles.length, "transaction")} as tiles, packed from the right in fee order. The arrow keys step through them, Enter opens one`}
              tiles={field.tiles}
              tracked={tracked}
              words={(id) => {
                const r = field.rows.find((x) => x.txid === id);
                return r ? tileWords(r, blockSeat(field, id)) : "";
              }}
              onOpen={onOpen}
              hint="a tile opens its transaction · the arrow keys step through them"
            >
              {field.room ? <span className="mm-room">{fKB(field.room)} KB of room left</span> : null}
            </Picture>
          </div>
          {still?.tiers ? (
            <p className="mm-key">
              {[...still.tiers].reverse().map((t) => (
                <span key={t.tier}>
                  <Tier tier={t.tier} /> {fI(t.rate)}
                </span>
              ))}
              <span>
                <i className="mm-kt" aria-hidden="true" /> tracked
              </span>
            </p>
          ) : null}
        </>
      ) : null}
      {/* it comes with the figures, which would push it down */}
      {words === UNAVAILABLE_WORDS.loading ? null : (
        <>
          <h3>what this is</h3>
          <p className="mm-box">
            A projection of the next {FORECAST_BLOCKS} blocks, which this site&apos;s server makes from one node&apos;s pool by the rule a node fills its own blocks with: highest fee per weight first. It is not a
            template any miner holds. A miner may also fill a block past the median and pay the penalty for it. Then all that waits behind it moves up.
          </p>
        </>
      )}
    </Sheet>
  );
}
