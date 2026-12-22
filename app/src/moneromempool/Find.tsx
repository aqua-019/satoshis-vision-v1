/**
 * moneromempool/Find.tsx — the find box and its answer (MM-3,
 * XMRIRISH-20261222-32).
 *
 * Nothing is sent while typing. Once find is pressed, `track.ts` says what the
 * entry is, and only a whole id or a height that the page does not hold is asked
 * for. The entry goes nowhere else: the form is never submitted, and the browser
 * is told not to keep it.
 */

import * as React from "react";
import { fAge, type QueueAnswer } from "./model";
import { nowS, type Lookup, type Lookups } from "./reads";
import {
  ASK_GAP_S,
  FIND_WARNING,
  FIND_WORDS,
  aheadWords,
  blockWords,
  chainWords,
  failedWords,
  findHere,
  gaugeOf,
  manyWords,
  noneHereWords,
  pendingWords,
  readEntry,
  type FoundBlock,
} from "./track";
import type { Following } from "./Lane";

/** What the live feed holds of a block. */
export interface FeedBlock {
  height: number;
  hash: string;
  txs: number;
  sizeKB: number;
  timestamp: number | null;
}

export interface FindProps {
  answer: QueueAnswer | null;
  blocks: readonly FeedBlock[];
  /** The newest block that the block list or the pool's answer knows of. */
  newest: number | null;
  /** When the block list was last read, unix s, once that read is an old one. */
  staleAt: number | null;
  now: number;
  look: Lookups;
  follow: Following;
  /** A pending transaction was found: show its row. */
  onRow(id: string): void;
  /** A block was found: ring its slab. Null: ring none. */
  onBlock(height: number | null): void;
}

/** `id`: the answer is about a transaction, or about an id that may still turn out to be one. */
interface Said {
  words: string;
  at: number;
  id?: string;
}

const failed = (l: Lookup<unknown>): string => failedWords(ASK_GAP_S - (nowS() - l.at));

/** `/` and the like belong to whoever is typing. */
const typing = (e: Element | null): boolean =>
  !!e?.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") || !!document.querySelector("[role='dialog']");

export function Find({ answer, blocks, newest, staleAt, now, look, follow, onRow, onBlock }: FindProps) {
  const [text, setText] = React.useState("");
  const [said, setSaid] = React.useState<Said | null>(null);
  const box = React.useRef<HTMLInputElement>(null);
  const warnId = React.useId();
  /** Counts finds and edits, so that a late answer to an older entry is dropped. */
  const turn = React.useRef(0);
  const tip = React.useRef(newest);
  tip.current = newest;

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

  const find = async () => {
    const e = readEntry(text);
    // nothing new to say: after a word list the box is empty, and a second press must not take the notice away
    if (e.kind === "empty") return;
    clear();
    const mine = turn.current;
    const live = () => turn.current === mine;
    const say = (words: string, id?: string) => {
      if (live()) setSaid({ words, id, at: nowS() });
    };
    const block = (b: FoundBlock) => {
      say(blockWords(b, tip.current, nowS()));
      if (live()) onBlock(b.height);
    };
    const held = (height: number): FoundBlock | null => {
      const b = blocks.find((x) => x.height === height);
      return b ? { height, txs: b.txs, weight: b.sizeKB > 0 ? Math.round(b.sizeKB * 1000) : null, timestamp: b.timestamp } : null;
    };
    const row = (id: string) => {
      onRow(id);
      say(pendingWords(id, answer) ?? "", id);
    };

    switch (e.kind) {
      case "seed":
        setText("");
        return say(FIND_WORDS.seed);
      case "address":
      case "other":
        return say(FIND_WORDS[e.kind]);
      case "height": {
        // where the pool's answer knows the newest one, the block list's age does not matter
        if (newest && e.height > newest) return say(aheadWords(e.height, newest, staleAt === null || answer?.tip === newest ? null : nowS() - staleAt));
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
        if (typeof t.got === "object") return say(chainWords(t.got, tip.current), e.hex);
        if (t.got === "failed") return say(failed(t));
        const b = await look.block(e.hex);
        if (typeof b.got === "object") return block(b.got);
        // a payment sent a moment ago reads like this, so it can be tracked too
        return b.got === "none" ? say(FIND_WORDS.none, e.hex) : say(failed(b));
      }
    }
  };

  const gauge = gaugeOf(text);
  const n = said?.id ? follow.tracks.find((t) => t.id === said.id)?.n : undefined;
  return (
    <>
      <form
        className="mm-find"
        role="search"
        aria-label="Find a transaction or a block"
        autoComplete="off"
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
          {said?.words}
        </span>
        {said && now - said.at >= 60 ? <span className="mm-dim">answered {fAge(now - said.at)} ago</span> : null}
        {said?.id ? (
          n ? (
            <span className="mm-n" ref={mark} tabIndex={-1}>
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
              {said.words === FIND_WORDS.none ? "track anyway" : "track"}
            </button>
          )
        ) : null}
        {said?.id && follow.refused?.from === "find" ? (
          <span className="mm-note" data-mm-refused="find">
            {follow.refused.words}
          </span>
        ) : null}
      </div>
    </>
  );
}
