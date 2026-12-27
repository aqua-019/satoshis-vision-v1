/**
 * moneromempool/Sheet.tsx — what the inspector's three views are made of
 * (MM-4, XMRIRISH-20261222-36).
 */

import * as React from "react";
import { SITE_ORIGIN } from "../../scripts/routes.mjs";
import type { Following } from "./Lane";
import { weighedRows } from "./insp";
import type { QueueAnswer, QueueRow, Src } from "./model";
import type { MmReads } from "./reads";
import type { FeedBlock } from "./track";
import { Chip, Copy, type OnOpen } from "./bits";

/** What the page knows, as every view of the inspector gets it. */
export interface Facts {
  now: number;
  /** The newest block of the block list: every height and every confirmation is counted from it. */
  newest: number | null;
  /** When the block list was last read, unix s, once that read is an old one. */
  staleAt: number | null;
  unlock: number;
  /** Seconds a block, and where that comes from. */
  refS: number | null;
  refWords: string;
  blocks: readonly FeedBlock[];
  /** The weight past which a block costs its miner a penalty. */
  median: number | null;
  reads: MmReads;
  follow: Following;
  answer: QueueAnswer | null;
  /** Why there is no usable pool list, "" when there is one. */
  unlisted: string;
  /** What is to be said about the one there is, and its age alone. */
  note: string;
  held: string;
  /** What is to be said beside a sum over the whole pool. */
  sums: string;
  /** Dollars an XMR. */
  price: number | null;
  /** `your tx` of the fee tiers. */
  shape: { name: string; weight: number };
  onOpen: OnOpen;
}

/** Every transaction of a mined block, highest fee first, once the page holds the block and what they weigh. The same rows until something of that is another. */
export function useWeighed({ follow: { look, tiers } }: Facts, height: number | null): readonly QueueRow[] | null {
  const block = height === null ? undefined : look.blocks.get(height);
  const got = block?.hash ? look.weights.get(block.hash)?.got : null;
  const floors = tiers?.map((t) => t.rate).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- each answer brings a new list of the tiers, and what counts of it is their rates
  return React.useMemo(() => (block?.ids && got && typeof got === "object" ? weighedRows(block.ids, got, tiers) : null), [block, got, floors]);
}

export interface SheetProps {
  /** `block` */
  kind: string;
  src: Src;
  /** `3 conf` */
  state: string;
  titleId: string;
  title: React.ReactNode;
  /** Null while this stands in its column at rest: then there is nothing to close. */
  onClose: (() => void) | null;
  children: React.ReactNode;
}

/** The head stays, and what is under it scrolls. The heading takes the focus when something is opened. */
export function Sheet({ kind, src, state, titleId, title, onClose, children }: SheetProps) {
  return (
    <>
      <div className="mm-ih">
        <span className="mm-ik">{kind}</span>
        <Chip src={src} />
        <span className="mm-ist" data-mm-i="state">
          {state}
        </span>
        {onClose ? (
          <button type="button" className="mm-ix" data-mm-close="" aria-label="close" onClick={onClose}>
            ×
          </button>
        ) : null}
      </div>
      <div className="mm-ib" data-mm-body="">
        <h2 id={titleId} tabIndex={-1} data-mm-heading="">
          {title}
        </h2>
        {children}
      </div>
    </>
  );
}

export function Rows({ children }: { children: React.ReactNode }) {
  return <dl className="mm-kv">{children}</dl>;
}
/** `src`: where the figure came from, when it is not what the head says. */
export function Row({ k, label, src, children }: { k: string; label: string; src?: Src; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {src ? <Chip src={src} /> : null}
        <span data-mm-i={k}>{children}</span>
      </dd>
    </div>
  );
}

/** What is said beside a figure. Without the dot the two would be read as one. */
export function Note({ children }: { children: React.ReactNode }) {
  return children ? <span className="mm-f"> · {children}</span> : null;
}

/** The first and the last sixteen characters are what one compares, so they stand out. `children`: what else can be done with it. */
export function Hash({ hex, name, what, children }: { hex: string; name: string; what: string; children?: React.ReactNode }) {
  const copy = <Copy text={() => hex} name={name} what={what} />;
  return (
    <>
      <p className="mm-hash">
        <span data-mm-i={name}>
          <b>{hex.slice(0, 16)}</b>
          {hex.slice(16, 48)}
          <b>{hex.slice(48)}</b>
        </span>
        {children ? null : <> {copy}</>}
      </p>
      {children ? (
        <p className="mm-acts">
          {copy}
          {children}
        </p>
      ) : null}
    </>
  );
}

const never = () => () => {};
/** `path`: this site's own address for what is shown. */
export function Repro({ path, children }: { path: string; children: React.ReactNode }) {
  // the static page names the site, and the page that a browser has taken over names the host that it came from
  const origin = React.useSyncExternalStore(never, () => window.location.origin, () => SITE_ORIGIN);
  const line = `curl -s ${origin}${path}`;
  return (
    <details className="mm-asm" data-mm-repro="">
      <summary>reproduce this figure</summary>
      <p>{children}</p>
      <pre>{line}</pre>
      <Copy text={() => line} name="curl" what="this line" />
    </details>
  );
}

/**
 * What a reader can ask the node for. The button stays while its answer is on its way; once there is nothing left to ask,
 * `children` alone stand here, and the focus goes to them if the button had it.
 */
export function Ask({ name, label, busy, wait = 0, onAsk, children }: {
  /** For `data-mm-ask`. */
  name: string;
  label: string | null;
  busy: boolean;
  /** Seconds until it can be asked again. */
  wait?: number;
  onAsk: () => void;
  children: React.ReactNode;
}) {
  const box = React.useRef<HTMLParagraphElement>(null);
  const had = React.useRef(false);
  React.useLayoutEffect(() => {
    if (had.current && !box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true });
  });
  const off = busy || wait > 0;
  return (
    <p
      className="mm-ask"
      data-mm-ask={name}
      ref={box}
      tabIndex={-1}
      onFocus={() => {
        had.current = true;
      }}
      onBlur={() => {
        had.current = false;
      }}
    >
      {label === null ? null : (
        <button
          type="button"
          className="mm-btn"
          aria-disabled={off || undefined}
          onClick={() => {
            if (!off) onAsk();
          }}
        >
          {busy ? "asking the node" : label}
        </button>
      )}
      <span>
        <span role="status">{children}</span>
        {label !== null && !busy && wait > 0 ? <span aria-hidden="true"> · again in {wait} s</span> : null}
      </span>
    </p>
  );
}
