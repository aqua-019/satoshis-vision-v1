/**
 * moneromempool/Find.tsx — the find box and its answer (MM-3,
 * XMRIRISH-20261222-32).
 *
 * Nothing is sent while typing. Once find is pressed, `track.ts` says what the
 * entry is, and only a whole id or a height that the page does not hold is asked
 * for. The entry goes nowhere else: the form is never submitted, and the browser
 * is told not to keep it.
 *
 * A whole transaction id is somebody's own payment more often than not. So it
 * opens at once, and it is followed for as long as it can still get confirmations
 * that count. The start of one leads to its row in the table instead.
 */

import * as React from "react";
import type { Open, OnOpen } from "./bits";
import { fAge, type QueueAnswer } from "./model";
import { nowS, type Lookup, type Lookups } from "./reads";
import {
  ASK_GAP_S,
  AWAITED_WORDS,
  FIND_WARNING,
  FIND_WORDS,
  aheadWords,
  blockFacts,
  blockWords,
  chainWords,
  droppedWords,
  failedWords,
  findHere,
  gaugeOf,
  isUnlocked,
  manyWords,
  noneHereWords,
  pendingWords,
  readEntry,
  type FeedBlock,
  type FoundBlock,
} from "./track";
import type { Following } from "./Lane";

export interface FindProps {
  answer: QueueAnswer | null;
  blocks: readonly FeedBlock[];
  /** The newest block of the block list: the only one that confirmations are counted from. */
  newest: number | null;
  /** When the block list was last read, unix s, once that read is an old one. */
  staleAt: number | null;
  now: number;
  /** Confirmations that unlock an output. */
  unlock: number;
  look: Lookups;
  follow: Following;
  /** Set to the id or the height that the line is about: what was heard about it is kept while the line stands. */
  about: React.MutableRefObject<string | number | null>;
  /** An entry is looked up, a whole id or null for any other: what is open and not about it may lie over the answer. */
  onAsk(id: string | null): void;
  /** A pending transaction was found by the start of its id: show its row. */
  onRow(id: string): void;
  /** A block was found: ring its slab. Null: ring none. */
  onBlock(height: number | null): void;
  onOpen: OnOpen;
}

interface Said {
  /** The line, with the confirmations up to a newest block. */
  words: (newest: number | null) => string;
  /** The newest block when it was said. */
  newest: number | null;
  /** The block it is about, or that holds what it is about. */
  height?: number | null;
  at: number;
  /** It is about a transaction, or about an id that may still turn out to be one. */
  id?: string;
  /** What `open` shows. Nothing where nothing was found. */
  open?: Open;
}

const failed = (l: Lookup<unknown>): string => failedWords(ASK_GAP_S - (nowS() - l.at));

/** `/` and the like belong to whoever is typing. */
const typing = (e: Element | null): boolean =>
  !!e?.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") || !!document.querySelector("[role='dialog']");

export function Find({ answer, blocks, newest, staleAt, now, unlock, look, follow, about, onAsk, onRow, onBlock, onOpen }: FindProps) {
  const [text, setText] = React.useState("");
  const [said, setSaid] = React.useState<Said | null>(null);
  about.current = said?.id ?? said?.height ?? null;
  const box = React.useRef<HTMLInputElement>(null);
  // what was typed before the script came is still in the box
  React.useLayoutEffect(() => setText(box.current?.value ?? ""), []);
  const warnId = React.useId();
  /** Counts finds and edits, so that a late answer to an older entry is dropped. */
  const turn = React.useRef(0);
  const tip = React.useRef(newest);
  tip.current = newest;
  // the line stays as it was said, but for confirmations that nobody could count then
  if (said?.height && newest !== null && newest >= said.height && said.height > (said.newest ?? 0)) setSaid({ ...said, newest });

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(document.activeElement)) return;
      e.preventDefault();
      box.current?.focus();
      box.current?.select();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /** The button goes with its press, and the focus to what stands in its place. */
  const pressed = React.useRef(false);
  const mark = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    if (pressed.current) mark.current?.focus();
    pressed.current = false;
  });

  const clear = () => {
    turn.current++;
    setSaid(null);
    onBlock(null);
  };

  /** The focus is at the box or nowhere: a press on the bare page puts it on what the box stands in. A reader who has gone on to something else stays there. */
  const waiting = () => {
    const at = document.activeElement;
    return !at || at.contains(box.current) || !!at.closest(".mm-find, .mm-ans");
  };
  const take = (id: string, followed: boolean, opens = true) => {
    if (followed) follow.track(id, "find");
    if (opens && box.current) onOpen({ kind: "tx", id }, box.current);
  };
  /** An id that the node did not know may have been sent a moment ago. The pool's list, which the page reads anyway, may bring it. */
  const awaited = said?.id && !said.open ? said.id : null;
  const came = awaited !== null && !!answer?.rows.some((r) => r.txid === awaited);
  React.useEffect(() => {
    if (!came || !awaited) return;
    setSaid({ words: () => pendingWords(awaited, answer) ?? "", newest: tip.current, at: nowS(), id: awaited, open: { kind: "tx", id: awaited } });
    take(awaited, true, waiting());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it comes
  }, [came]);

  const find = async () => {
    const e = readEntry(text);
    // nothing new to say: after a word list the box is empty, and a second press must not take the notice away
    if (e.kind === "empty") return;
    clear();
    onAsk(e.kind === "id" ? e.hex : null);
    const mine = turn.current;
    const live = () => turn.current === mine;
    const say = (words: string | Said["words"], more: Partial<Said> = {}) => {
      if (live()) setSaid({ words: typeof words === "string" ? () => words : words, newest: tip.current, at: nowS(), ...more });
    };
    const block = (b: FoundBlock) => {
      const { height } = b;
      // it has no confirmations, and at its height another block would open
      if (b.dropped) return say(droppedWords(height));
      const at = nowS();
      say((n) => blockWords(b, n, at), { height, open: { kind: "block", height } });
      if (live()) onBlock(height);
    };
    const held = (height: number) => blockFacts(height, blocks, look.blocks.get(height));
    const row = (id: string) => {
      say(pendingWords(id, answer) ?? "", { id, open: { kind: "tx", id } });
      if (e.kind === "id") take(id, true);
      else onRow(id);
    };

    switch (e.kind) {
      case "seed":
        setText("");
        return say(FIND_WORDS.seed);
      case "address":
      case "other":
        return say(FIND_WORDS[e.kind]);
      case "height": {
        // one node may have it already: then it is asked, and its word on the height goes no further than that
        if (newest && e.height > newest && e.height > (answer?.tip ?? 0)) return say(aheadWords(e.height, newest, staleAt === null ? null : nowS() - staleAt));
        const b = held(e.height);
        if (b) return block(b);
        say(FIND_WORDS.asking);
        const l = await look.block(e.height);
        if (typeof l.got === "object") return block(l.got);
        return say(l.got === "none" ? FIND_WORDS.noBlock : failed(l));
      }
      case "prefix":
      case "id": {
        const here = findHere(e.hex, answer?.rows ?? [], blocks);
        const n = here.ids.length + here.heights.length;
        if (n > 1) return say(manyWords(n, e.hex));
        if (here.ids.length) return row(here.ids[0]);
        if (here.heights.length) return block(held(here.heights[0]) as FoundBlock);
        if (e.kind === "prefix") return say(noneHereWords(e.hex));
        say(FIND_WORDS.asking);
        const t = await look.tx(e.hex);
        // the box has changed since: this entry is not asked about any further
        if (!live()) return;
        const tx = t.got;
        if (typeof tx === "object") {
          say((n) => chainWords(tx, n), { height: tx.height, id: e.hex, open: { kind: "tx", id: e.hex } });
          onBlock(tx.height);
          return take(e.hex, !isUnlocked(tx, { newest: tip.current, now: nowS(), unlock }), waiting());
        }
        if (tx === "failed") return say(failed(t));
        const b = await look.block(e.hex);
        if (typeof b.got === "object") return block(b.got);
        // a payment sent a moment ago reads like this, so it can be tracked too
        return b.got === "none" ? say(FIND_WORDS.none, { id: e.hex }) : say(failed(b));
      }
    }
  };

  const gauge = gaugeOf(text);
  const { open } = said ?? {};
  const n = said?.id ? follow.tracks.find((t) => t.id === said.id)?.n : undefined;
  return (
    <>
      <form
        className="mm-find"
        role="search"
        aria-label="Find a transaction or a block"
        autoComplete="off"
        // until the script is there the Enter key does nothing: any other method would load the page anew, without the text and the keys
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          void find();
        }}
      >
        <span className="mm-in">
          <span aria-hidden="true">❯</span>
          <input
            ref={box}
            type="text"
            value={text}
            placeholder="height · block hash · txid"
            aria-label="Height, block hash or transaction id"
            aria-describedby={warnId}
            aria-keyshortcuts="/"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            onChange={(e) => {
              setText(e.currentTarget.value);
              clear();
            }}
          />
          {gauge ? (
            <span className="mm-gauge" data-full={gauge.full ? 1 : 0} data-mm-gauge="">
              {gauge.words}
            </span>
          ) : null}
          <kbd aria-hidden="true">/</kbd>
        </span>
        <button type="submit" className="mm-btn">
          find
        </button>
      </form>
      <div className="mm-ans">
        <span className="mm-warn" id={warnId}>
          {FIND_WARNING}
        </span>
        <span className="mm-said" role="status" data-mm-said="">
          {said?.words(said.newest)}
        </span>
        {said && now - said.at >= 60 ? <span className="mm-dim">answered {fAge(now - said.at)} ago</span> : null}
        {said?.id ? (
          n ? (
            <span className="mm-n mm-tag" ref={mark} tabIndex={-1}>
              tracked · {n}
            </span>
          ) : (
            <button
              type="button"
              className="mm-btn"
              data-mm-find-track=""
              onClick={() => {
                pressed.current = true;
                follow.track(said.id as string, "find");
              }}
            >
              {open ? "track" : "track anyway"}
            </button>
          )
        ) : null}
        {awaited && !n ? (
          <span data-mm-awaited="">{AWAITED_WORDS}</span>
        ) : null}
        {open ? (
          <button type="button" className="mm-btn" data-mm-find-open="" onClick={(e) => onOpen(open, e.currentTarget)}>
            open
          </button>
        ) : null}
        {said?.id && follow.refused?.from === "find" && follow.refused.id === said.id ? (
          <span className="mm-note" data-mm-refused="find">
            {follow.refused.words}
          </span>
        ) : null}
      </div>
    </>
  );
}
