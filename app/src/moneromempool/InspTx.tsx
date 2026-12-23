/**
 * moneromempool/InspTx.tsx — one transaction in the inspector (MM-4, XMRIRISH-20261222-36).
 *
 * OPENING ONE SENDS NOTHING when it is on the page. What the page does not hold stands as
 * `not read` until the reader asks for it, because asking names the id to this site's
 * server. The exception is one out of a mined block's list that this page did not see
 * pending, because it holds nothing else about it: `Inspector.tsx` asks for it at once.
 * Every request goes through `Lookups`.
 *
 * What is hidden on the chain is drawn as fog. What is public is shown, but no word here
 * ties a key to a person: a key image is not a sender, and a one-time key no recipient.
 */

import * as React from "react";
import { R } from "../../scripts/routes.mjs";
import { DASH, blockName, fClk, fI } from "./model";
import { fUSD } from "./list";
import { RING_SIZE, fExact, rctWords, seatWords, slotsOf, unlockOf } from "./insp";
import { ASK_GAP_S, fUTC, laneState, lockWords, measuresOf, plural, sightedWords, type ChainTx, type LaneState, type Tracked } from "./track";
import { Chip, Copy, Tier } from "./bits";
import { Funnel } from "./Funnel";
import { Ask, Hash, Note, Repro, Row, Rows, Sheet, type Facts } from "./Sheet";

const NOT_READ = "not read";
/** Public, and too long to read: both ends are enough to compare. */
const short = (hex: string | null): string => (hex === null ? DASH : `${hex.slice(0, 8)}…${hex.slice(-4)}`);
const MOST_KEYS = 4;

/** Up to four of something, each on its own line, then how many more there are. */
function Few({ all }: { all: readonly string[] }) {
  return (
    <span className="mm-few">
      {all.slice(0, MOST_KEYS).map((x, i) => (
        <span key={i}>{x}</span>
      ))}
      {all.length > MOST_KEYS ? <span>+{fI(all.length - MOST_KEYS)} more</span> : null}
    </span>
  );
}

/** What such a list, or the word that stands in its place, is. Under a list it has a line of its own. */
const Beside = ({ few, children }: { few: boolean; children: React.ReactNode }) => (few ? <span className="mm-ln">{children}</span> : <Note>{children}</Note>);

const titleOf = (st: LaneState, words: string): string => {
  if (st.kind === "unlocked") return "Unlocked";
  if (st.kind === "mined") return "Mined";
  if (st.now) return "Pending";
  return words[0].toUpperCase() + words.slice(1);
};

export function InspTx({ id, from, f, titleId, onClose }: { id: string; from?: number; f: Facts; titleId: string; onClose: () => void }) {
  const { follow, now, newest, unlock, refS, answer, unlisted, price, reads, onOpen } = f;
  const { look, lane, guest, refused, track, stop } = follow;
  const n = lane.find((x) => x.id === id)?.n;
  const t: Tracked = guest?.id === id ? guest : { n: 0, id, last: null, here: false, left: null, height: from ?? null, lock: null };
  const asked = look.asked.get(id);
  // a word that is out of date is forgotten there; what it said about the transaction itself stays true
  const told = React.useRef<ChainTx | null>(null);
  if (asked?.got && typeof asked.got === "object") told.current = asked.got;
  const chain = told.current;

  const said = laneState(t, asked, { ...follow.chain, now, unlock, ref: refS, unlisted, listAt: reads.queue.last?.at ?? 0 });
  // before there is an answer nobody knows its confirmations, not even that it has none
  const state: LaneState = said.kind === "asking" || said.kind === "failed" ? { ...said, conf: null } : said;
  const modelled = answer ? answer.model !== null : true;
  const u = unlockOf(t, state, { newest, now, ref: refS, modelled });
  const m = measuresOf(t, asked);
  const row = t.last?.row;
  // the lane asks about what it follows, and asks again; about any other one nobody does
  const words = n ? state.words : state.kind === "failed" ? "the read failed" : state.kind === "asking" && !asked?.busy ? "not looked up yet" : state.words;
  const { conf, need } = state;
  const mined = t.height !== null;
  const pending = state.kind === "pending" && state.now;
  const height = t.height === null ? "" : fI(t.height);

  const fee = row?.fee ?? chain?.fee ?? null;
  const ins = chain?.inputs ?? row?.inputs ?? null;
  const outs = chain?.outputs ?? row?.outputs ?? null;
  const seen = t.last ? t.last.row.seen : (chain?.received ?? null);
  const reward = chain?.coinbase === true;
  const rings = chain ? chain.spends.map((s) => s.ring ?? RING_SIZE) : Array.from({ length: ins ?? 0 }, () => RING_SIZE);
  const tags = chain ? chain.outs.map((o) => o.tag) : Array.from({ length: outs ?? 0 }, () => null);

  const wait = asked && !asked.busy ? Math.max(0, Math.ceil(ASK_GAP_S - (now - asked.at))) : 0;
  // one that nobody follows and that left the pool can be asked about again: its block is not known
  const offer = !chain || (!mined && !t.here && !n && state.kind !== "pool");
  const say = asked?.busy
    ? ""
    : asked?.got === "failed" || (asked && asked.got === null)
      ? "the read failed"
      : asked?.got === "none"
        ? "this node knows it neither in its pool nor in a block"
        : chain
          ? "read from the node"
          : "";

  return (
    <Sheet
      kind="transaction"
      src="node"
      state={state.kind === "unlocked" ? "unlocked" : mined ? `${conf === null ? DASH : fI(conf)} conf` : state.now ? `0-conf${m.tier ? ` · ${m.tier}` : ""}` : ""}
      titleId={titleId}
      title={
        <>
          {titleOf(state, words)}
          {n ? <span className="mm-voice"> tracked {n}</span> : null}
        </>
      }
      onClose={onClose}
    >
      <Hash hex={id} name="id" what="the transaction id">
        <button type="button" className="mm-btn" data-mm-i-track={n ?? ""} aria-label={n ? `stop tracking ${n}` : undefined} onClick={() => (n ? stop(id) : track(id, "open"))}>
          {n ? "stop" : "track"}
        </button>
        <Copy
          text={() => `${window.location.origin}${R.LIVE_MEMPOOL}/tx/${id}`}
          label="copy link"
          name="link"
          done="link copied · share it only where naming this transaction is fine"
          refused="the browser refused, so nothing was copied"
        />
        {/* the lane says it out loud */}
        {refused?.from === "open" ? (
          <span className="mm-note" data-mm-refused="open">
            {refused.words}
          </span>
        ) : null}
      </Hash>
      <p className="mm-why">The link names this transaction. It is made when you press, and shown nowhere before.</p>
      {pending && f.note ? (
        <p className="mm-note" data-mm-i="note">
          {f.note}
        </p>
      ) : null}

      <h3>confirmations · {need === Infinity ? "locked until a date" : need === unlock ? "one slot per block" : `one slot per tenth of ${fI(need)} blocks`}</h3>
      <div className="mm-slots" aria-hidden="true">
        {slotsOf(t, state, unlock, modelled).map((s, i) => (
          <span key={i} data-slot={s.state || "none"}>
            {s.label}
          </span>
        ))}
      </div>
      <p className="mm-sl" data-mm-i="line">
        <span>
          <b>
            {conf === null ? DASH : fI(state.kind === "unlocked" ? need === Infinity ? unlock : need : conf)}
            {need === Infinity ? "" : ` of ${fI(need)}`}
          </b>
          {state.kind === "unlocked"
            ? ` · spendable since ${u.at}`
            : mined
              ? ` · mined in ${height}${conf === null ? "" : need === Infinity ? " · its lock is a date" : ` · ${fI(need - conf)} more`}`
              : pending && answer
                ? ` · ${seatWords(answer, id)}${modelled ? ` · lands in ${blockName(row?.block ?? null)}` : ""}`
                : ` · ${words}`}
        </span>
        <span>{need === Infinity ? "spendable at that date" : `spendable at ${fI(need)}`}</span>
      </p>
      <dl className="mm-k4">
        {(
          [
            ["needs", u.needs],
            ["unlocks at", u.at],
            ["about when", u.when],
            ["10–90 % span", u.span],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd data-mm-i={k}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mm-why">
        <Chip src="model" />{" "}
        {state.kind === "unlocked"
          ? "nothing is left to wait for"
          : need === Infinity
            ? "its lock is a date, so no block brings it closer"
            : refS === null
              ? "no time a block is known"
              : `${fClk(refS)} a block, ${f.refWords}${u.span === DASH ? "" : " · each block is memoryless, so the span widens with every block still needed"}`}
      </p>

      <Rows>
        <Row k="rate" label="fee rate">
          {reward ? (
            `${DASH} · a miner's own transaction pays none`
          ) : (
            <>
              <span className="mm-d">{m.rate}</span> {m.tier ? <Tier tier={m.tier} /> : null}
            </>
          )}
        </Row>
        <Row k="fee" label="fee">
          {fee === null || reward ? DASH : `${fExact(fee)} XMR`}
          {fee === null || reward ? null : <Note>{price === null ? `${DASH} USD` : `${fUSD(fee, price)} · CoinGecko`}</Note>}
        </Row>
        <Row k="size" label={row ? "weight" : "size"}>
          {m.size}
          {ins === null || outs === null ? null : (
            <Note>
              {fI(ins)} in → {fI(outs)} out
            </Note>
          )}
        </Row>
        <Row k="position" label="position" src={pending ? "model" : undefined}>
          {mined ? (
            <button type="button" className="mm-go" data-mm-i-block="" onClick={(e) => onOpen({ kind: "block", height: t.height as number }, e.currentTarget)}>
              mined in {height}
            </button>
          ) : pending && answer ? (
            [seatWords(answer, id), modelled ? blockName(row?.block ?? null) : "no model"].join(" · ")
          ) : t.here && t.last ? (
            `last known: ${t.last.place}`
          ) : (
            DASH
          )}
        </Row>
        <Row k="seen" label="first seen">
          {seen === null ? DASH : sightedWords(t, asked ?? (chain ? { at: 0, newest: null, got: chain, busy: false } : undefined), now)}
          <Note>{seen !== null ? fUTC(seen) : t.last ? "nobody here saw it arrive" : "not seen pending here"}</Note>
        </Row>
        <Row k="amount" label="amount">
          {reward ? (
            "public in a miner's own transaction, but not read here"
          ) : (
            <>
              <span className="mm-fog" aria-hidden="true" /> <span className="mm-f">hidden by RingCT: fog means private, not missing</span>
            </>
          )}
        </Row>
        <Row k="ring" label="ring size">
          {reward ? (
            "no ring: it spends nothing"
          ) : chain ? (
            <>
              {[...new Set(chain.spends.map((s) => (s.ring === null ? DASH : fI(s.ring))))].join(", ") || DASH}
              <Note>{rctWords(chain.rct)}</Note>
            </>
          ) : (
            <>
              {mined ? NOT_READ : RING_SIZE}
              {mined ? null : <Note>the network&apos;s rule · signature type {NOT_READ}</Note>}
            </>
          )}
        </Row>
        <Row k="image" label="spent-output tag">
          {reward ? (
            "none: its coins are new"
          ) : (
            <>
              {chain ? <Few all={chain.spends.map((s) => short(s.image))} /> : NOT_READ}
              <Beside few={!!chain}>{ins === 1 ? "a key image" : "key images"}, never “sender”</Beside>
            </>
          )}
        </Row>
        <Row k="outs" label="outputs">
          {chain ? <Few all={chain.outs.map((o) => `${short(o.key)}${o.tag ? ` · tag ${o.tag}` : ""}`)} /> : outs === null ? NOT_READ : fI(outs)}
          <Beside few={!!chain}>{outs === 1 ? "a one-time key" : "one-time keys"}, never “to:”</Beside>
        </Row>
        <Row k="lock" label="lock">
          {chain ? lockWords(chain.lock) : t.lock === null ? NOT_READ : lockWords(t.lock)}
          {need > unlock && need !== Infinity ? <Note>the first block that may spend it</Note> : null}
        </Row>
      </Rows>
      <Ask name="tx" label={offer ? (asked && !asked.busy ? "read it again" : "read it from the node") : null} busy={asked?.busy === true} wait={offer ? wait : 0} onAsk={() => void look.tx(id)}>
        {say || (offer && !asked?.busy ? "This names the id to this site's server." : "")}
      </Ask>

      {rings.length && tags.length ? (
        <>
          <h3>ring funnel · {plural(rings.reduce((a, b) => a + b, 0), "strand")} enter and none is marked</h3>
          <Funnel rings={rings} tags={tags} fee={fee} />
          <p className="mm-why">Every strand is as wide as the next, because amounts are hidden. The fee is the only public number.</p>
        </>
      ) : null}

      <Repro path={`/api/xmr/tx/${id}`}>
        The node&apos;s own record of this transaction: its fee, its size in bytes, its rings, its key images and its one-time keys. It holds no weight and no amount.
      </Repro>
    </Sheet>
  );
}
