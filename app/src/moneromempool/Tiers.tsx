/**
 * moneromempool/Tiers.tsx — the node's four fee tiers, by where they land
 * (MM-3, XMRIRISH-20261222-32). `list.ts` decides the cards and their words.
 */

import * as React from "react";
import type { FieldLink } from "./Field";
import { fI, tierRank, type QueueAnswer } from "./model";
import { TX_SHAPES, UNITS, buildTiers, costOf, rateIn, type TierCard, type Unit } from "./list";
import { Tier } from "./bits";
import { Head } from "./Plot";
import { Sky, Weather } from "./Weather";

export interface TiersProps {
  answer: QueueAnswer | null;
  /** Why there is no usable list, or what is to be said about the one there is. */
  unlisted: string;
  note: string;
  /** Seconds a block: the page's mean, or the target. */
  refS: number | null;
  /** The block the next one will be. */
  height: number | null;
  /** The feed's dollar price of one XMR, and its age in words when it is stale. */
  price: number | null;
  priceNote: string;
  link: FieldLink;
  /** `your tx`: its place in `TX_SHAPES`. The inspector goes by it too. */
  shape: number;
  onShape(i: number): void;
  /** How much of one block is pending, or null: for the streaks. */
  full: number | null;
}

/** What it costs, in XMR and in dollars, or in XMR alone where the rate above it is in dollars already. */
function Cost({ words, unit }: { words: string; unit: Unit }) {
  const [xmr, usd] = words.split(" · ");
  return (
    <p className="mm-cost" data-mm-k="cost">
      {xmr}
      {unit === "usd" ? null : (
        <>
          <i className="mm-dot"> · </i>
          <span>{usd}</span>
        </>
      )}
    </p>
  );
}

export const Tiers = React.memo(function Tiers({ answer, unlisted, note, refS, height, price, priceNote, link, shape, onShape, full }: TiersProps) {
  const [unit, setUnit] = React.useState<Unit>("wt");
  const [over, setOver] = React.useState<number | null>(null);
  const id = React.useId();
  const { weight } = TX_SHAPES[shape];
  const view = React.useMemo(() => (answer ? buildTiers(answer, refS) : null), [answer, refS]);

  // the line in the block face follows the card under the pointer, also when an answer changes that card
  const at = view?.kind === "four" && over !== null ? view.cards[over] : null;
  // a card that goes from under the pointer sends no word of it
  if (over !== null && !at) setOver(null);
  React.useEffect(() => {
    link.join(at);
    return () => link.join(null);
  }, [link, at]);

  const rate = (c: TierCard) => {
    const r = rateIn(unit, c.rate, weight, price);
    return (
      <>
        {r.figure} <small>{r.of}</small>
      </>
    );
  };
  return (
    <section className="mm-cell mm-c mm-tiers" aria-labelledby={`${id}-t`} data-mm-tiers={view?.kind ?? "none"} data-unit={unit}>
      <Sky seed={2} />
      <Head id={`${id}-t`} title="fee tiers" src={["node", "model"]} from="Sources: rates from the node, positions from the model" gloss="by block position, minutes second" note={note}>
        <span className="mm-seg" role="group" aria-label="Unit of the rates">
          {(Object.keys(UNITS) as Unit[]).map((u) => (
            <button key={u} type="button" aria-pressed={unit === u} data-mm-unit={u} onClick={() => setUnit(u)}>
              {UNITS[u]}
            </button>
          ))}
        </span>
      </Head>
      <div className="mm-tb">
      {!view || view.kind === "words" ? (
        <p className="mm-fc-words" data-mm-tiers-words="">
          {view ? view.words : unlisted}
        </p>
      ) : (
        <>
          {view.kind === "one" ? (
            <div className="mm-one">
              <div>
                <p className="mm-ov">every tier · next block{height === null ? "" : ` · #${fI(height)}`}</p>
                <p className="mm-big" data-mm-k="rate">
                  {rate(view.cards[0])}
                </p>
                <Cost words={costOf(view.cards[0].rate, weight, price)} unit={unit} />
              </div>
              <ul className="mm-rates" aria-label="The four rates">
                {view.cards.map((c) => (
                  <li key={c.tier} data-mm-tier={c.tier}>
                    <Tier tier={c.tier} /> {rateIn(unit, c.rate, weight, price).figure}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ul className="mm-four" onPointerLeave={() => setOver(null)}>
              {view.cards.map((c, i) => (
                <li
                  key={c.tier}
                  className="mm-card"
                  data-mm-tier={c.tier}
                  data-tier={tierRank(c.tier)}
                  style={{ "--w": (c.share ?? 0).toFixed(3) } as React.CSSProperties}
                  onPointerEnter={() => setOver(i)}
                >
                  <Tier tier={c.tier} />
                  <p className="mm-pos" data-mm-k="place">
                    {c.place}
                  </p>
                  <p className="mm-big" data-mm-k="rate">
                    {rate(c)}
                  </p>
                  <Cost words={costOf(c.rate, weight, price)} unit={unit} />
                  <span className="mm-share" role="img" aria-label={c.share === null ? "share of the pending weight unknown" : `${Math.round(c.share * 100)}% of the pending weight`}>
                    <i />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mm-your">
            <label htmlFor={`${id}-s`}>your tx</label>
            <select id={`${id}-s`} value={shape} onChange={(e) => onShape(Number(e.currentTarget.value))} data-mm-shape="">
              {TX_SHAPES.map((s, i) => (
                <option key={s.name} value={i}>
                  {s.name} · {fI(s.weight)} wt
                </option>
              ))}
            </select>
            {price === null ? null : (
              <span data-mm-price="">
                at ${price.toFixed(2)} an XMR, CoinGecko{priceNote ? <span className="mm-stale"> · {priceNote}</span> : null}
              </span>
            )}
          </div>
        </>
      )}
        <div className="mm-last">
          {!view || view.kind === "words" ? null : (
            <p className="mm-why" data-mm-tiers-note="">
              {view.note}
            </p>
          )}
          <Weather full={full} />
        </div>
      </div>
    </section>
  );
});
