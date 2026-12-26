/**
 * updates/Latest.tsx — the line under the strip: the newest entry of the wire, and with its two buttons the seven before it. The
 * one the reader has gone to stays there when a newer one comes.
 */

import * as React from "react";
import { Out } from "./bits";
import { useNow } from "./clock";
import { day, time } from "./dates";
import { useWire } from "./wire";

export function Latest() {
  const items = useWire().items.slice(0, 8);
  const started = useNow() !== null;
  const [key, setKey] = React.useState<string | null>(null);
  const [near, setNear] = React.useState(false);
  const i = Math.max(0, items.findIndex((item) => item.key === key));
  const { at, timed, who, text, links } = items[i];
  const go = (by: number) => setKey(items[(i + by + items.length) % items.length].key);
  return (
    <div className="u-latest" data-started={started || undefined} onFocus={() => setNear(true)}>
      <b className="u-mono">Latest</b>{" "}
      <span className="u-mono">
        {day(at)}
        {timed && <i> {time(at)} UTC</i>}
      </span>{" "}
      <span aria-live={near ? "polite" : undefined}>
        <span key={key} data-turned={key ? true : undefined}>
          <Out to={links[0]} arrow={false}>
            {who}: {text}
          </Out>
        </span>
      </span>{" "}
      <span className="u-mono">
        {i + 1} / {items.length}
      </span>
      <button type="button" aria-label="Earlier item" onClick={() => go(1)}>
        ‹
      </button>
      <button type="button" aria-label="Later item" onClick={() => go(-1)}>
        ›
      </button>
    </div>
  );
}
