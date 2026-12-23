/**
 * moneromempool/Payouts.tsx — what the newest block of a pool that pays in the block itself paid
 * to whom: how much, that is, for Monero shows no names (MM-5, XMRIRISH-20261223-37).
 *
 * A BUBBLE IS AN AMOUNT THAT THE CHAIN SHOWS. Where the amounts are not known there are none, and
 * never some of equal size in their stead.
 */

import * as React from "react";
import { DASH, fI, fXMR, type BlockRecRow, type RecordFeed } from "./model";
import { bubbleAt, bubblePath, bySize, clusterIn, fPay, packing, shadeOf, widerOf, type Cluster } from "./cells";
import { usePayouts, type Lookups } from "./reads";
import { ASK_GAP_S } from "./track";
import { payoutWords, whoMined, whoWords } from "./who";
import { Pip } from "./bits";
import { Head, Plot, useSeen, type Draw } from "./Plot";
import { Ask, type Facts } from "./Sheet";

const EDGE = 8;
/** So far from a bubble a pointer still means it, px: the smallest are less than two across. */
const NEAR = 6;

/**
 * The cluster for a box so much wider than high, null until it is laid. A part of it is laid at a time, each in a task of
 * its own, so that hundreds of them do not hold the page up. The one for another shape of box stands until then.
 */
function useCluster(amounts: readonly number[] | null, wider: number | null): Cluster | null {
  const [made, setMade] = React.useState<{ of: readonly number[]; cluster: Cluster } | null>(null);
  React.useEffect(() => {
    if (!amounts || wider === null) return;
    const work = packing(amounts, wider);
    const go = () => {
      const part = work.next();
      if (part.done) setMade({ of: amounts, cluster: part.value });
      else timer = window.setTimeout(go);
    };
    let timer = window.setTimeout(go);
    return () => window.clearTimeout(timer);
  }, [amounts, wider]);
  return made && made.of === amounts ? made.cluster : null;
}

/** `record`: null while there is none. `out`: and there will be none, for now. */
export function Payouts({ f, record, out, look }: { f: Facts; record: RecordFeed<BlockRecRow> | null; out: boolean; look: Lookups }) {
  const id = React.useId();
  const [near, isNear] = useSeen<HTMLElement>();
  const [on, setOn] = React.useState<string | null>(null);
  const { reads, now, blocks, onOpen } = f;

  const { of, shown, busy, failed, again } = usePayouts(record, blocks, look, isNear, on !== null);
  const known = failed === null ? shown : null;
  const at = known ? { height: known.block.height, payouts: known.payouts } : of;
  const pays = known?.pays ?? null;
  const all = React.useMemo(() => pays && bySize(pays), [pays]);
  const [wider, setWider] = React.useState<number | null>(null);
  const sized = React.useCallback((w: number, h: number) => setWider(w && h ? widerOf(w, h) : null), []);
  const cluster = useCluster(pays, wider);
  const sum = React.useMemo(() => pays && pays.reduce((a, b) => a + b, 0), [pays]);
  const draw = React.useCallback<Draw>(
    (w, h) => {
      if (!cluster) return null;
      const { bubbles } = cluster;
      const to = clusterIn(cluster, w, h, EDGE);
      const shades = ["", "", "", ""];
      for (const b of bubbles) shades[shadeOf(b.amount, bubbles[0].amount)] += bubblePath(b, to);
      return (
        <svg width={w} height={h} aria-hidden="true">
          {shades.map((d, i) => (
            <path key={i} className="mm-bub" data-at={i} d={d} />
          ))}
        </svg>
      );
    },
    [cluster],
  );
  const mark = React.useCallback<Draw>(
    (w, h) => {
      const here = cluster?.bubbles.find((b) => String(b.i) === on);
      return cluster && here ? (
        <svg width={w} height={h} aria-hidden="true">
          <path className="mm-out" d={bubblePath(here, clusterIn(cluster, w, h, EDGE))} />
        </svg>
      ) : null;
    },
    [cluster, on],
  );

  const who = at && whoWords(whoMined(reads.names, now, at.height, blocks.find((b) => b.height === at.height)?.hash ?? null));
  const wait = failed === null ? 0 : Math.max(0, Math.ceil(ASK_GAP_S - (now - failed)));
  const none = !at ? (
    out ? "the block record does not answer" : record ? "no recorded block pays more than two outputs" : "reading the block record"
  ) : failed !== null ? (
    <Ask name="payouts" label="read them again" busy={busy} wait={wait} onAsk={again}>
      the read of its payouts failed
    </Ask>
  ) : !known ? (
    "reading the amounts"
  ) : !pays ? (
    "the amounts are not known here"
  ) : undefined;
  return (
    <section className="mm-cell mm-c mm-pay" aria-labelledby={id} data-mm-payouts={all ? "ok" : "none"} data-height={at?.height}>
      <i className="mm-near" ref={near} aria-hidden="true" />
      <Head id={id} title="coinbase payouts" src={["node"]} gloss="paid out in the block itself" note={at && out ? "the block record does not answer" : ""} />
      <div className="mm-paid">
        {at ? (
          <button type="button" className="mm-btn" data-mm-payouts-of="" onClick={(e) => onOpen({ kind: "block", height: at.height }, e.currentTarget)}>
            {at.payouts === null ? `${DASH} payouts` : payoutWords(at.payouts)} in {fI(at.height)}
          </button>
        ) : (
          <span className="mm-btn">{DASH}</span>
        )}
        <p className="mm-by" data-mm-k="who">
          {who ? (
            <>
              {who.mark ? <Pip mark={who.mark} /> : null} <b>{who.name}</b>
              {who.how || who.mark === null ? ` · ${who.how || "miner not known here"}` : ""}
            </>
          ) : (
            DASH
          )}
        </p>
      </div>
      <Plot
        name="payouts"
        label={all ? `${payoutWords(all.length)}, ${fXMR(sum ?? 0)} XMR in all. The biggest is ${fPay(all[0].amount)} XMR` : "Payouts"}
        ids={all?.map((b) => String(b.i)) ?? []}
        words={(key) => {
          const b = all?.find((q) => String(q.i) === key);
          return b ? `payout ${fPay(b.amount)} XMR` : "";
        }}
        part={(x, y, w, h) => {
          if (!cluster) return undefined;
          const to = clusterIn(cluster, w, h, EDGE);
          return bubbleAt(cluster, (x - to.x) / to.k, (y - to.y) / to.k, NEAR / to.k)?.i.toString();
        }}
        on={on}
        setOn={setOn}
        hint="a bubble is a payout, its area the amount"
        none={none}
        draw={draw}
        mark={mark}
        sized={sized}
      />
      <p className="mm-am" data-mm-k="sum">
        <b className="mm-voice">{sum === null ? DASH : fXMR(sum)} XMR</b> in all
      </p>
      <p className="mm-gl">
        Coinbase payouts are the only output amounts that Monero shows. Other pools pay later, out of their own wallet, in ordinary transactions with hidden amounts.
      </p>
    </section>
  );
}
