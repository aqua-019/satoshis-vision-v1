/**
 * moneromempool/Payouts.tsx — what the newest block of a pool that pays in the block itself paid
 * to whom: how much, that is, for Monero shows no names (MM-5, XMRIRISH-20261223-37).
 * `Bubbles.tsx` draws them.
 */

import * as React from "react";
import { DASH, fI, type BlockRecRow, type RecordFeed } from "./model";
import { usePayouts, type Lookups } from "./reads";
import { ASK_GAP_S } from "./track";
import { payoutWords, whoMined, whoWords } from "./who";
import { Pip } from "./bits";
import { Bubbles } from "./Bubbles";
import { Head, useSeen } from "./Plot";
import { Ask, type Facts } from "./Sheet";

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
    <section className="mm-cell mm-c mm-pay" aria-labelledby={id} data-mm-payouts={pays ? "ok" : "none"} data-height={at?.height}>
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
      <Bubbles name="payouts" pays={pays} none={none} on={on} setOn={setOn} />
      <p className="mm-gl">
        Coinbase payouts are the only output amounts that Monero shows. Other pools pay later, out of their own wallet, in ordinary transactions with hidden amounts.
      </p>
    </section>
  );
}
