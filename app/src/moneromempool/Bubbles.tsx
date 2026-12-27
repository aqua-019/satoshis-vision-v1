/**
 * moneromempool/Bubbles.tsx — what a block paid out in itself, for the payouts cell and for the
 * block's own sheet alike, so that both show the same (MM-5, XMRIRISH-20261223-37; its own file
 * since MM-5b, XMRIRISH-20261223-40). `cells.ts` decides where each of them lies.
 *
 * A BUBBLE IS AN AMOUNT THAT THE CHAIN SHOWS. Where the amounts are not known there are none, and
 * never some of equal size in their stead.
 */

import * as React from "react";
import { DASH, fXMR } from "./model";
import { bubbleAt, bubblePath, bySize, clusterIn, fPay, packing, shadeOf, widerOf, type Cluster } from "./cells";
import { payoutWords } from "./who";
import { Plot, type Draw } from "./Plot";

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

export interface BubblesProps {
  /** For `data-mm-plot`. */
  name: string;
  /** Each payout, piconero, or null while they are not known. `none` says why. */
  pays: readonly number[] | null;
  none: React.ReactNode;
  /** The payout that is read out. */
  on: string | null;
  setOn: (id: string | null) => void;
}
/** The bubbles, and what they come to. */
export function Bubbles({ name, pays, none, on, setOn }: BubblesProps) {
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
  return (
    <>
      <Plot
        name={name}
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
    </>
  );
}
