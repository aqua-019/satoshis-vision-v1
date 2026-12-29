/**
 * moneromempool/InspTx.tsx — one transaction in the inspector (MM-4, XMRIRISH-20261222-36;
 * its pictures, `Pics.tsx`, are MM-5b's, XMRIRISH-20261223-40).
 *
 * OPENING ONE SENDS NOTHING when it is on the page. What the page does not hold stands as
 * `not read` until the reader asks for it, because asking names the id to this site's
 * server. The exception is one out of a mined block's list of which the page holds nothing:
 * it did not see it pending, and cannot say what the block's transactions weigh.
 * `Inspector.tsx` asks for that one at once. Whether one in a block has a lock of its own is
 * said by that block's weights: `Lane.tsx` reads them, and they do not name it.
 * How old its ring members are is asked for once its own record is here, and so its id was
 * named already. Every request goes through `Lookups`.
 *
 * What is hidden on the chain is drawn as fog. What is public is shown, but no word here
 * ties a key to a person: a key image is not a sender, and a one-time key no recipient.
 */

import * as React from "react";
import { R } from "../../scripts/routes.mjs";
import { DASH, blockName, fClk, fI } from "./model";
import { fUSD, seenBy } from "./list";
import { RING_SIZE, fExact, filledOf, rctWords, seatWords, slotsOf, unlockOf } from "./insp";
import { agesOf } from "./pics";
import { ASK_GAP_S, FIND_WORDS, LOCK, READ_FAILED, agoWords, confirmationsOf, fUTC, lockWords, measuresOf, plural, seenAt, type ChainTx, type LaneState, type Rings, type Tracked } from "./track";
import { Chip, Copy, Tier } from "./bits";
import type { Inspected } from "./Inspector";
import { Funnel } from "./Funnel";
import { Given } from "./Given";
import { stateOf } from "./Lane";
import { NOT_READ, Pics, Receipt } from "./Pics";
import { Ask, Hash, Note, Repro, Row, Rows, Sheet, useWeighed, type Facts } from "./Sheet";

const ASKING = FIND_WORDS.asking;
const UNREAD = "could not be read";
const NO_LIST = "no block list to count from";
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

type InspTxProps = { id: string; from?: number; sought: Inspected["sought"]; onSeek: Inspected["seek"]; f: Facts; titleId: string; onClose: () => void };
export function InspTx({ id, from, sought, onSeek, f, titleId, onClose }: InspTxProps) {
  const { follow, now, newest, unlock, refS, answer, unlisted, price, reads, onOpen } = f;
  const { look, lane, guest, refused, track, stop } = follow;
  const n = lane.find((x) => x.id === id)?.n;
  const t: Tracked = guest?.id === id ? guest : { n: 0, id, last: null, here: false, left: null, height: from ?? null, lock: null };
  const asked = look.asked.get(id);
  // a word that is out of date is forgotten there; what it said about the transaction itself stays true
  const told = React.useRef<ChainTx | null>(null);
  if (asked?.got && typeof asked.got === "object") told.current = asked.got;
  const chain = told.current;

  const state = stateOf(follow, t, { now, unlock, refS, unlisted, listAt: reads.queue.last?.at ?? 0 });
  const { conf, need, unread } = state;
  /** Nobody can say whether it has a lock of its own, so ten confirmations do not make it unlocked. */
  const unsure = unread !== "" && conf !== null && conf >= need;
  const modelled = answer ? answer.model !== null : true;
  const u = unlockOf(t, state, { newest, now, ref: refS, modelled });
  const block = useWeighed(f, t.height);
  const mine = block?.find((r) => r.txid === id) ?? null;
  const m = measuresOf(t, asked, mine);
  const row = mine ?? t.last?.row;
  /** The node has it in no transaction, and is asked whether it is a block's hash. */
  const seeking = asked?.got === "none" && sought !== null && sought.words === null;
  // the lane asks about what it follows, and asks again; about any other one nobody does
  const words = seeking ? ASKING : n ? state.words : state.kind === "failed" ? READ_FAILED : state.kind === "asking" && !asked?.busy ? "not looked up yet" : state.words;
  const mined = t.height !== null;
  /** Of these its state counts no more than ten while nobody can say more. */
  const confs = mined ? confirmationsOf(t.height as number, newest) : 0;
  const pending = state.kind === "pending" && state.now;
  const height = t.height === null ? "" : fI(t.height);

  const fee = row?.fee ?? chain?.fee ?? null;
  const ins = chain?.inputs ?? row?.inputs ?? null;
  const outs = chain?.outputs ?? row?.outputs ?? null;
  const seen = seenAt(t, chain?.received ?? null, reads.first);
  const reward = chain?.coinbase === true;
  const paid = chain?.pays?.reduce((a, b) => a + b, 0) ?? null;
  const spends = chain?.spends ?? null;
  const rings = React.useMemo(() => spends?.map((s) => s.ring ?? RING_SIZE) ?? Array.from({ length: ins ?? 0 }, () => RING_SIZE), [spends, ins]);
  const tags = chain ? chain.outs.map((o) => o.tag) : Array.from({ length: outs ?? 0 }, () => null);

  // where its ring members come from is asked for once, and only when its id was named already
  const old = chain?.rct === 0;
  const ringed = chain !== null && !reward;
  const heard = look.rings.get(id);
  const due = ringed && !heard;
  const { readRings } = look;
  const fits = React.useCallback((r: Rings) => newest === null || agesOf(r, rings, newest, t.height) !== null, [rings, newest, t.height]);
  React.useEffect(() => {
    if (due) readRings(id, fits);
  }, [due, id, fits, readRings]);
  const members = heard?.got && typeof heard.got === "object" ? heard.got : null;
  const ages = React.useMemo(() => members && agesOf(members, rings, newest, t.height), [members, rings, newest, t.height]);
  const lost = ringed && (heard?.got === "failed" || heard?.got === "none");

  // one that nobody follows and that left the pool can be asked about again: its block is not known
  const again = !chain || (!mined && !t.here && !n && state.kind !== "pool");
  const going = due || (ringed && heard?.got === null);
  const busy = going || seeking || (again && asked?.busy === true);
  const offer = again || busy || lost;
  const since = again ? asked?.at : heard?.at;
  const wait = offer && !busy && since !== undefined ? Math.max(0, Math.ceil(ASK_GAP_S - (now - since))) : 0;
  const say =
    going || seeking || asked?.busy
      ? ""
      : asked?.got === "failed" || (asked && asked.got === null)
        ? READ_FAILED
        : asked?.got === "none"
          ? (sought?.words ?? "this node knows it neither in its pool nor in a block")
          : lost
            ? "ring ages failed"
            : chain
              ? "read from the node"
              : "";
  /** What stands where its own record would, while that is not here. */
  const blank = asked?.busy ? ASKING : asked ? UNREAD : NOT_READ;
  /** Why nobody can say how old its ring members are. */
  const ageless = going ? ASKING : members && newest === null ? NO_LIST : heard ? UNREAD : blank;
  const inRings = React.useMemo(() => (members && ages ? { heights: members.heights, ages, cut: members.cut } : ageless), [members, ages, ageless]);

  return (
    <Sheet
      kind="transaction"
      src="node"
      state={state.kind === "unlocked" ? "unlocked" : mined ? `${confs === null ? DASH : fI(confs)} conf` : state.now ? `0-conf${m.tier ? ` · ${m.tier}` : ""}` : ""}
      titleId={titleId}
      title={
        <>
          {titleOf(state, words)}
          {n ? (
            <>
              {" "}
              <span className="mm-tag">tracked {n}</span>
            </>
          ) : null}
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
      <p className="mm-note mm-hold">{pending && f.note ? <span data-mm-i="note">{f.note}</span> : null}</p>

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
            : unread
              ? ` · ${unread}`
              : mined
                ? ` · mined in ${height}${conf === null ? "" : need === Infinity ? " · its lock is a date" : ` · ${fI(need - conf)} more`}`
                : pending && answer
                  ? ` · ${seatWords(answer, id)}${modelled ? ` · lands in ${blockName(row?.block ?? null)}` : ""}`
                  : ` · ${words}`}
        </span>
        <span>{need === Infinity ? "spendable at that date" : unread ? `${fI(need)} at the least` : `spendable at ${fI(need)}`}</span>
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
          : unsure
            ? "if it has none, it is unlocked"
            : need === Infinity
              ? "its lock is a date, so no block brings it closer"
              : refS === null
                ? "no time a block is known"
                : `${fClk(refS)} a block, ${f.refWords}${u.span === DASH ? "" : " · each block is memoryless, so the span widens with every block still needed"}`}
      </p>

      <h3>pictures · what the chain says of it</h3>
      <Pics
        id={id}
        parts={filledOf(state, unlock)}
        hard={state.kind === "unlocked" ? 1 : unsure ? 0.9 : (conf ?? 0) / need}
        done={state.kind === "unlocked"}
        waits={state.kind === "unlocked" ? "unlocked, and complete" : conf === null ? "nobody here knows how many confirmations it has" : need === Infinity ? "locked until a date" : `${fI(conf)} of ${fI(need)} confirmations${unread && `, ${unread}`}`}
        reward={reward}
        rings={rings}
        blank={blank}
        ages={ages ?? ageless}
        cut={members?.cut === true}
        old={old}
        fee={fee}
        outs={outs}
        keys={chain && chain.outs}
        among={mined ? (block ?? `mined in ${height}`) : pending && answer ? answer : words}
      />

      <Ask
        name="tx"
        label={offer ? (lost || (asked && !asked.busy) ? "read it again" : "read it from the node") : null}
        busy={busy}
        wait={wait}
        onAsk={() => {
          // one that the pool has is no block's hash
          if (again && sought && !t.last) onSeek(id);
          else if (again) void look.tx(id);
          if (lost) readRings(id, fits);
        }}
      >
        {say || (offer && !busy ? "This names the id to this site's server." : "")}
      </Ask>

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
          {seen.at === null ? DASH : `${seenBy(seen.by)} ${agoWords(seen, now)}`}
          <Note>{seen.at !== null ? fUTC(seen.at) : t.last ? "nobody here saw it arrive" : "not seen pending here"}</Note>
        </Row>
        <Row k="amount" label="amount">
          {reward ? (
            <>
              {paid === null ? DASH : `${fExact(paid)} XMR`} in all
              <Note>{outs === null ? "to an unknown number of outputs" : `to ${plural(outs, "output")}`}</Note>
            </>
          ) : old ? (
            <>
              {NOT_READ}
              <Note>public, because it is from before RingCT</Note>
            </>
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
          {t.lock === null ? unread.slice(LOCK.length) || blank : lockWords(t.lock)}
          {need > unlock && need !== Infinity ? <Note>the first block that may spend it</Note> : null}
        </Row>
      </Rows>
      {rings.length && tags.length ? (
        <>
          <h3>ring funnel · {plural(rings.reduce((a, b) => a + b, 0), "strand")} enter and none is marked</h3>
          <Funnel rings={rings} tags={tags} fee={fee} old={old} />
          <p className="mm-why">
            {old ? "Every strand is as wide as the next. The amounts are public, as it is from before RingCT, and not read here." : "Every strand is as wide as the next, because amounts are hidden. The fee is the only public number."}
          </p>
        </>
      ) : null}

      {chain ? <Given raw={chain.raw} reward={reward} old={old && !reward} members={inRings} /> : null}
      {state.kind === "unlocked" ? <Receipt id={id} line={`unlocked\u00a0· spendable\u00a0· mined in\u00a0${height}\u00a0· receipt art from the txid`} /> : null}

      <Repro path={`/api/xmr/tx/${id}`}>
        {reward
          ? "The node's own record of this transaction: its size in bytes, its one-time keys and what each of them was paid. It holds no weight."
          : "The node's own record of this transaction: its fee, its size in bytes, its rings, its key images and its one-time keys. It holds no weight and no amount."}
        {ringed ? " How old its ring members are is at the same address, with decoys in place of tx." : null}
      </Repro>
    </Sheet>
  );
}
