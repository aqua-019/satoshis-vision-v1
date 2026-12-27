/**
 * updates/Wire.tsx — the live wire: everything that has a day, the newest first, and a tab for each kind.
 *
 * It is one element between the story and the decisions, and where there is room updates.css puts it beside the sections. The tabs
 * are radio buttons, so they need no script. Nothing in it moves by itself: while it is in the window, or its list is not at the
 * top, the list stays as it is, and a button says how many entries have come since, or that some have changed or gone. Its day is
 * the one of what it shows. A replay hides the entries of the last ten days and lets them come back one by one. They all keep their
 * places, and the list is moved along them.
 */

import * as React from "react";
import { useReducedMotion } from "@/design/useReducedMotion";
import { Out, useIsoLayoutEffect } from "./bits";
import { useNow } from "./clock";
import { DAY, day, dayAndYear, time } from "./dates";
import { Named } from "./Named";
import { address } from "./sources";
import { useFacts } from "./useFacts";
import { dayOf, KINDS, useWire, type Item, type Kind } from "./wire";

const DAYS = 10;
/** From one entry of a replay to the next. */
const STEP_MS = 420;

/** The tab that is picked. One can be picked before the script is there, and it stays. */
const picked = () => (typeof document === "undefined" ? undefined : document.querySelector<HTMLInputElement>(".u-kinds :checked")?.value) ?? "all";

export function Wire() {
  const { sources } = useFacts();
  const newest = useWire();
  const started = useNow() !== null;
  const still = useReducedMotion();
  const box = React.useRef<HTMLElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const [first] = React.useState(picked);
  const [seen, setSeen] = React.useState(true);
  const [shown, setShown] = React.useState(newest);
  const { items, unread, checked } = shown;
  const known = new Set(items.map(({ key }) => key));
  const since = newest.items.filter(({ key }) => !known.has(key)).length;
  const alike = shown === newest || JSON.stringify(newest.items) === JSON.stringify(items);
  /** How many of the newest entries are still to come. Null when nothing is played. */
  const [coming, setComing] = React.useState<number | null>(null);
  const [said, setSaid] = React.useState("");

  React.useEffect(() => {
    const io = new IntersectionObserver((entries) => setSeen(entries[entries.length - 1].isIntersecting));
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  React.useEffect(() => {
    if (shown !== newest && coming === null && (alike || (!seen && list.current!.scrollTop === 0))) setShown(newest);
  }, [shown, newest, alike, seen, coming]);

  const top = () => void (list.current!.scrollTop = 0);
  const played = items.filter((item) => item.at >= items[0].at - DAYS * DAY);
  const play = () => {
    setComing(played.length);
    setSaid("");
  };
  const stop = () => {
    setComing(null);
    top();
  };
  React.useEffect(() => {
    if (coming === null) return;
    if (still) return stop();
    const timer = setTimeout(() => {
      if (coming === 0) {
        stop();
        setSaid("Replay finished.");
        return;
      }
      const kind = picked();
      let next = coming - 1;
      while (next > 0 && kind !== "all" && items[next].kind !== kind) next--;
      setComing(next);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [coming, items, still]);
  // The entry that has come last stands at the top, under its day.
  useIsoLayoutEffect(() => {
    if (coming === null) return;
    const entry = [...list.current!.querySelectorAll<HTMLElement>("li:not([data-coming]), .u-none")].find((el) => el.offsetHeight > 0);
    list.current!.scrollTop = entry ? entry.offsetTop - (entry.closest(".u-day")?.querySelector("h3")!.offsetHeight ?? 0) : list.current!.scrollHeight;
  }, [coming]);

  const last = coming === null ? null : items[coming];
  const days = new Map<number, number[]>();
  items.forEach(({ at }, i) => {
    const on = Math.floor(at / DAY);
    days.set(on, [...(days.get(on) ?? []), i]);
  });
  const count = (kind: Kind | "all") =>
    items.filter((item, i) => i >= (coming ?? 0) && (kind === "all" || item.kind === kind)).length || (unread.includes(kind as Kind) ? "—" : 0);

  return (
    <div className="u-side">
      <section ref={box} id="wire" className="u-card u-wire" aria-labelledby="wire-title">
        <div>
          <h2 id="wire-title">Live wire</h2>
          <a className="u-skip" href="#decisions">
            Skip the wire
          </a>
          {coming === null && !alike ? (
            <button
              type="button"
              className="u-mono"
              onClick={() => {
                setShown(newest);
                top();
                list.current!.focus({ preventScroll: true }); // the button goes with the press
              }}
            >
              {since ? `Show ${since} new` : "Show update"}
            </button>
          ) : (
            <span className="u-mono">
              {coming === null ? `As of ${day(checked)}` : "Replay "}
              {last && <span>{dayOf(last)}</span>}
            </span>
          )}
          {started && !still && (
            <button type="button" className="u-replay" onClick={coming === null ? play : stop}>
              {coming === null ? `Replay ${DAYS} days` : "Stop replay"}
            </button>
          )}
          <span className="u-sr" role="status">
            {said}
          </span>
        </div>
        <div className="u-kinds" role="radiogroup" aria-label="Kind" onChange={() => coming === null && top()}>
          {[["all", "All"] as const, ...KINDS].map(([kind, name]) => (
            <label key={kind}>
              <input type="radio" name="wire" value={kind} defaultChecked={kind === first} data-still={!played.some((item) => kind === "all" || item.kind === kind) || undefined} />
              {name} <i>{count(kind)}</i>
            </label>
          ))}
        </div>
        <div ref={list} className="u-list" tabIndex={0} role="group" aria-label="Items, newest first" data-playing={coming !== null || undefined}>
          {[...days].map(([on, of]) => (
            <div key={on} className="u-day" data-kind={[...new Set(of.map((i) => items[i].kind))].join(" ")} data-coming={of[of.length - 1] < (coming ?? 0) || undefined}>
              <h3 className="u-mono">{dayAndYear(on * DAY)}</h3>
              <ol>
                {of.map((i) => (
                  <Entry key={items[i].key} item={items[i]} coming={i < (coming ?? 0)} now={i === coming} />
                ))}
              </ol>
            </div>
          ))}
          {KINDS.map(
            ([kind]) =>
              !items.some((item) => item.kind === kind) && (
                <p key={kind} className="u-none" data-kind={kind}>
                  {unread.includes(kind) ? "Not read yet." : "Nothing of this kind yet."}
                </p>
              ),
          )}
        </div>
        <div className="u-feeds">
          <h3 className="u-mono">
            Feeds <span>Times are UTC</span>
          </h3>
          <ul>
            {sources.map((s, i) => (
              <li key={i}>
                <Out to={s.href} arrow={false}>
                  {s.name}
                </Out>{" "}
                · {s.text}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

const Entry = React.memo(function Entry({ item: { kind, at, timed, who, where, text, links, repo }, coming, now }: { item: Item; coming: boolean; now: boolean }) {
  return (
    <li data-kind={kind} data-coming={coming || undefined} data-now={now || undefined}>
      {timed ? <time dateTime={new Date(at).toISOString()}>{time(at)}</time> : <span aria-hidden="true">·</span>}
      <p>
        <span>
          <small>{KINDS.find(([id]) => id === kind)![2]}</small>{" "}
          <b>
            <Named>{who}</Named>
          </b>
          {where && ` · ${where}`}
        </span>{" "}
        <Named repo={repo}>{text}</Named>
      </p>
      <span>
        {links.filter(address).map((to, i) => (
          <a key={i} href={to} target="_blank" rel="noopener noreferrer" aria-label={i ? `Open source ${i + 1}` : "Open the source"}>
            ↗
          </a>
        ))}
      </span>
    </li>
  );
});
