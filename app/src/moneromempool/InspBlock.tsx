/**
 * moneromempool/InspBlock.tsx — a mined block in the inspector (MM-4, XMRIRISH-20261222-36).
 *
 * The block list, the recorded rows and what this page saw pending fill what they can.
 * One read of the block itself brings the rest, and none is made for a block that was
 * read already. What nobody recorded is an em-dash.
 *
 * `pool_name` in that read is not a finding, and it is not shown. Who mined a block comes
 * from `who.ts` alone.
 */

import * as React from "react";
import { DASH, TIER_LABELS, auditMark, fI, fKB, freshFeed, tierRank, type FeeRow } from "./model";
import { fExact, fewWords, intervalWords, mosaicOf, mosaicShapes, rewardOf, tileWords } from "./insp";
import { ASK_GAP_S, blockFacts, confirmationsOf, fSpan, fUTC, plural, type ChainTx, type FoundBlock } from "./track";
import { payoutWords, whoMined, whoWords, type Pool } from "./who";
import type { Lookup } from "./reads";
import { Copy, Picture, Pip, Tier } from "./bits";
import { Ask, Hash, Note, Repro, Row, Rows, Sheet, type Facts } from "./Sheet";

const FIRST = 6;
const MORE = 50;
const READING = "reading the block from the node";
const OTHER = "the node gave another block";
const short = (hex: string, tail = 6): string => `${hex.slice(0, 12)}…${hex.slice(-tail)}`;

/** Another site, which learns nothing from the visit but the visit. */
function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
      {children}
    </a>
  );
}

/**
 * What a reader needs to repeat the proof. The block's own transaction is read when this is opened, once.
 * The view key itself is on the pool's page and not here. `none`: why it is not known which transaction that is.
 */
function Proof({ pool, coinbase, none, ask, now }: { pool: Pool; coinbase: string | null; none: string; ask: (id: string) => Promise<Lookup<ChainTx>>; now: number }) {
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [said, setSaid] = React.useState<{ id: string; l: Lookup<ChainTx> } | null>(null);
  const last = said && said.id === coinbase ? said.l : null;
  const got = last && typeof last.got === "object" ? last.got : null;
  const read = () => {
    if (!coinbase) return;
    setBusy(true);
    void ask(coinbase).then((l) => {
      setBusy(false);
      setSaid({ id: coinbase, l });
    });
  };
  const due = open && coinbase !== null && !last;
  React.useEffect(() => {
    if (due) read();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once: opened again, it shows what it has
  }, [due]);
  const one = got?.outs.length === 1;
  return (
    <details className="mm-asm" data-mm-proof="" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>check this proof yourself</summary>
      <Rows>
        <Row k="proof-address" label="pool's address">
          {pool.address ? (
            <>
              {short(pool.address)} <Copy text={() => pool.address as string} name="address" what="the pool's address" />
            </>
          ) : (
            DASH
          )}
        </Row>
        <Row k="proof-key" label="view key">
          {pool.page ? <Out href={pool.page}>published by the pool</Out> : "published by the pool"}
        </Row>
        <Row k="proof-pub" label="transaction key">
          {got?.pub ?? DASH}
        </Row>
        <Row k="proof-out" label="output">
          {got && got.outs.length ? (
            <>
              {one ? null : <span>{plural(got.outs.length, "output")}: which of them is the pool&apos;s is not recorded</span>}
              {got.outs.slice(0, 4).map((o, i) => (
                <span key={i} className="mm-ln">
                  {i + 1} · key {o.key ?? DASH} · view tag {o.tag ?? DASH}
                </span>
              ))}
              {got.outs.length > 4 ? <span className="mm-ln">+{fI(got.outs.length - 4)} more</span> : null}
            </>
          ) : (
            DASH
          )}
        </Row>
      </Rows>
      {got ? null : (
        <Ask
          name="proof"
          label={last && !busy ? "read it again" : null}
          busy={busy}
          wait={last ? Math.max(0, Math.ceil(ASK_GAP_S - (now - last.at))) : 0}
          onAsk={read}
        >
          {!coinbase ? none : last && !busy ? "the block's own transaction could not be read" : "reading the block's own transaction from the node"}
        </Ask>
      )}
      <p>
        A view key shows what an address receives, and it cannot spend. From the pool&apos;s view key and the transaction key above anybody can work out the
        one-time key that a payment to the pool&apos;s address has in this transaction. {one ? "The output above has that key" : "One of the outputs has that key"},
        so the block paid the pool. This site worked that out when it recorded the block, and does not repeat it here.
      </p>
    </details>
  );
}

/** The block's transactions by fee tier: `n` counts them from the slowest tier up. */
function TierBar({ row }: { row: FeeRow }) {
  const all = row.n.reduce((a, b) => a + b, 0);
  const tiers = TIER_LABELS.map((tier, i) => ({ tier, n: row.n[i] })).reverse();
  return (
    <>
      <div className="mm-bar" data-mm-tierbar={row.n.join()} aria-hidden="true">
        {tiers.map(({ tier, n }) => (n ? <i key={tier} data-tier={tierRank(tier)} style={{ width: `${((100 * n) / all).toFixed(3)}%` }} /> : null))}
      </div>
      <p className="mm-key">
        {tiers.map(({ tier, n }) => (
          <span key={tier}>
            <Tier tier={tier} /> {fI(n)}
          </span>
        ))}
      </p>
    </>
  );
}

export function InspBlock({ height, f, titleId, onClose }: { height: number; f: Facts; titleId: string; onClose: () => void }) {
  const { now, newest, unlock, refS, blocks, median, reads, follow, onOpen } = f;
  const { look, tracks } = follow;
  const read = look.blocks.get(height);
  const b = blockFacts(height, blocks, read);

  /* what is not held is read once, and again only when the reader asks */
  const { block } = look;
  const [busy, setBusy] = React.useState(false);
  const [last, setLast] = React.useState<Lookup<FoundBlock> | null>(null);
  const get = React.useCallback(() => {
    setBusy(true);
    void block(height).then((l) => {
      setBusy(false);
      setLast(l);
    });
  }, [block, height]);
  const held = read !== undefined;
  React.useEffect(() => {
    if (!held) get();
  }, [held, get]);

  const rec = freshFeed(reads.record, now);
  const row = rec?.rows.get(height);
  const fees = freshFeed(reads.fees, now)?.rows.get(height);
  const conf = confirmationsOf(height, newest);
  const who = whoMined(reads.names, now, height, b?.hash ?? null);
  const w = whoWords(who);
  const payouts = row?.payouts ?? who.outputs;
  const audit = auditMark(height, reads.sessionAudits.get(height), row);
  const before = blocks.find((x) => x.height === height - 1)?.timestamp ?? look.blocks.get(height - 1)?.timestamp ?? rec?.rows.get(height - 1)?.timestamp ?? null;
  const empty = b?.txs === 0;
  const paid = fees?.fees ?? (empty ? 0 : null);
  const weight = b?.weight ?? null;
  const reward = rewardOf(b?.reward ?? null, paid, weight !== null && median !== null && weight > median);

  /* its transactions */
  const ids = b?.ids ?? null;
  const [shown, setShown] = React.useState(FIRST);
  const list = React.useRef<HTMLUListElement>(null);
  const pressed = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const at = pressed.current;
    pressed.current = null;
    // the button went with its press: the first of the new ones takes the focus
    if (at !== null && ids && shown >= ids.length) list.current?.querySelectorAll<HTMLElement>("button")[at]?.focus({ preventScroll: true });
  }, [shown, ids]);

  const { saw } = reads;
  const mos = React.useMemo(() => (ids ? mosaicOf(ids, saw, weight) : null), [ids, saw, weight]);
  const shapes = React.useMemo(() => (mos?.enough ? mosaicShapes(mos.rows, weight as number) : []), [mos, weight]);
  const tracked = React.useMemo(() => new Set(tracks.map((t) => t.id)), [tracks]);

  const wait = last && !busy ? Math.max(0, Math.ceil(ASK_GAP_S - (now - last.at))) : 0;
  const missed = !held && last !== null && !busy;
  const reading = !held && !missed;
  const other = missed && typeof last.got === "object";
  const count = b?.txs ?? null;
  const proof = who.how === "viewkey" && who.pool;
  const more = (
    <>
      <Row k="audit" label="audit" src={audit?.src ?? "recorded"}>
        {audit ? `▲${audit.up} added · ▼${audit.down} left out` : DASH}
        {audit ? <span className="mm-ln">against the projection: {audit.facts}</span> : null}
      </Row>
      <Row k="difficulty" label="difficulty">
        {b?.difficulty ? `${(b.difficulty / 1e9).toFixed(2)} G` : DASH}
      </Row>
    </>
  );

  return (
    <Sheet
      kind="block"
      src="node"
      state={conf === null ? "" : `${fI(conf)} conf`}
      titleId={titleId}
      title={
        <>
          Block {fI(height)}
          {conf === null ? null : <span className="mm-voice"> {conf >= unlock ? "engraved" : "hardening"}</span>}
        </>
      }
      onClose={onClose}
    >
      {b?.hash ? <Hash hex={b.hash} name="hash" what="the block hash" /> : null}
      {held && !last ? null : (
        <Ask name="block" label={missed ? "read it again" : null} busy={busy} wait={wait} onAsk={get}>
          {reading
            ? READING
            : missed
              ? last.got === "none"
                ? "this node has no block at that height"
                : last.got === "failed"
                  ? "the read failed"
                  : "the node gave another block than the one that is listed at that height"
              : "read from the node"}
        </Ask>
      )}

      <Rows>
        <Row k="time" label="time">
          {b?.timestamp ? fUTC(b.timestamp) : DASH}
          {b?.timestamp ? <Note>{fSpan(now - b.timestamp)} ago · miner&apos;s clock</Note> : null}
        </Row>
        <Row k="conf" label="confirmations">
          {conf === null ? DASH : fI(conf)}
          <Note>
            {conf === null
              ? "the block list has not reached it"
              : conf >= unlock
                ? "unlocked · spendable"
                : `unlocks in ${fI(unlock - conf)}${refS === null ? "" : ` · ~${Math.max(1, Math.round(((unlock - conf) * refS) / 60))} min`}`}
          </Note>
        </Row>
        <Row k="interval" label="interval">
          {intervalWords(b?.timestamp ?? null, before)}
          {b?.timestamp && before !== null ? <Note>after {fI(height - 1)}</Note> : null}
        </Row>
        <Row k="weight" label="weight">
          {weight === null ? DASH : `${fKB(weight)} KB`}
          {weight === null || !median ? null : <Note>{Math.round((100 * weight) / median)} % of today&apos;s {fKB(median)} KB median</Note>}
        </Row>
        <Row k="txs" label="transactions">
          {count === null ? DASH : fI(count)}
          {count === null ? null : <Note>{empty ? "empty block: only the miner's own transaction" : "and the miner's own"}</Note>}
        </Row>
        <Row k="payouts" label="payouts" src="recorded">
          {payouts === null ? DASH : payoutWords(payouts)}
        </Row>
        <Row k="median" label="median fee" src="recorded">
          {fees?.rateMedian ? <span className="mm-d">{fI(fees.rateMedian)} pcn/B</span> : DASH}
          {empty ? <Note>empty block</Note> : null}
        </Row>
        <Row k="fees" label="total fees" src="recorded">
          {paid === null ? DASH : `${fExact(paid)} XMR`}
        </Row>
        <Row k="reward" label="reward">
          <span className="mm-d">{reward.total === DASH ? DASH : `${reward.total} XMR`}</span>
          {reward.tail ? (
            <Note>
              tail {reward.tail} + fees {reward.fees}
              {reward.penalty ? ` − penalty ${reward.penalty}, for a weight past the median` : ""}
            </Note>
          ) : null}
        </Row>
        <Row k="who" label="mined by" src="recorded">
          <span className="mm-who" data-how={who.how}>
            {w.mark ? (
              <>
                <Pip mark={w.mark} />
                {"\u00a0"}
              </>
            ) : null}
            <b>{w.name}</b>
          </span>
          {w.how ? (
            <span className="mm-ln" data-mm-how="">
              {w.how}
              {who.how === "sidechain" && payouts !== null ? ` · ${payoutWords(payouts)}` : ""}
            </span>
          ) : null}
          {w.say ? (
            <span className="mm-ln" data-mm-say="">
              {w.say} {who.how === "sidechain" && who.pool?.page ? <Out href={who.pool.page}>{who.pool.page.replace("https://", "")}</Out> : null}
            </span>
          ) : null}
        </Row>
        {proof ? null : more}
      </Rows>
      {proof ? (
        <>
          <Proof
            pool={proof}
            coinbase={b?.coinbase ?? null}
            none={reading ? READING : other ? OTHER : missed ? "the block could not be read" : "the node did not name the block's own transaction"}
            ask={look.tx}
            now={now}
          />
          <Rows>{more}</Rows>
        </>
      ) : null}

      <h3>transactions · in the block&apos;s own order</h3>
      {empty ? (
        <p className="mm-box" data-mm-i="list">
          empty block: only the miner&apos;s own transaction
        </p>
      ) : ids ? (
        <div className="mm-box">
          <ul className="mm-txl" ref={list} data-mm-i="list">
            {ids.slice(0, shown).map((id) => {
              const r = saw.get(id)?.rate ?? null;
              return (
                <li key={id}>
                  <button type="button" className="mm-go" data-mm-i-tx="" aria-label={`open transaction ${id.slice(0, 12)}`} onClick={(e) => onOpen({ kind: "tx", id, height }, e.currentTarget)}>
                    {id.slice(0, 12)} … {id.slice(-6)}
                  </button>
                  {r === null ? null : <span>{fI(r)} pcn/wt</span>}
                </li>
              );
            })}
          </ul>
          {shown < ids.length ? (
            <button
              type="button"
              className="mm-btn"
              data-mm-i-more=""
              onClick={(e) => {
                if (e.detail === 0) pressed.current = shown;
                setShown(shown + MORE);
              }}
            >
              {fI(Math.min(MORE, ids.length - shown))} more of {fI(ids.length)}
            </button>
          ) : null}
        </div>
      ) : (
        <p className="mm-box" data-mm-i="list">
          {reading ? READING : other ? `not known: ${OTHER}` : missed ? "its list could not be read" : "the node gave no whole list of its transactions"}
        </p>
      )}

      {empty ? null : mos?.enough ? (
        <>
          <h3>block mosaic · highest fee first</h3>
          <Picture
            name="mosaic"
            className="mm-mos"
            label={`Mosaic of block ${fI(height)}: the ${plural(mos.rows.length, "transaction")} this page saw pending, and ${fKB(mos.rest)} KB of the rest. The arrow keys step through them, Enter opens one`}
            shapes={shapes}
            tracked={tracked}
            words={(id) => {
              const i = mos.rows.findIndex((r) => r.txid === id);
              return i < 0 ? "" : tileWords(mos.rows[i]);
            }}
            onOpen={onOpen}
            height={height}
            hint={`${fI(mos.rows.length)} of ${fI(count ?? mos.rows.length)} transactions, each with the weight it had while it was pending`}
          />
          <p className="mm-why" data-mm-i="rest">
            <i className="mm-hatch" aria-hidden="true" /> {fKB(mos.rest)} KB: the miner&apos;s own transaction, and what this page did not see pending
          </p>
        </>
      ) : (
        <>
          <h3>fee tiers · by number of transactions</h3>
          {fees && fees.txs > 0 ? <TierBar row={fees} /> : null}
          <p className="mm-why" data-mm-i="nomosaic">
            {!ids
              ? `The mosaic needs the block's list${reading ? ", which is being read" : other ? `, and ${OTHER}` : missed ? ", which could not be read" : ", which the node did not give whole"}.`
              : !weight
                ? "The mosaic needs the block's weight, which nobody gave."
                : !mos
                  ? "What this page saw of it pending weighs more than the whole block, so one of the figures is wrong and there is no mosaic."
                  : fewWords(mos.rows.length, ids.length)}{" "}
            {fees && fees.txs > 0 ? "The bar is from the recorded fee row." : "No fee row is recorded for it."}
          </p>
        </>
      )}

      <Repro path={`/api/xmr/block/${height}`}>
        This site&apos;s own read of the block: its hash, time, weight, reward, difficulty and the ids of its transactions. Fees, payouts, the audit and the miner come from
        this site&apos;s records.
      </Repro>
    </Sheet>
  );
}
