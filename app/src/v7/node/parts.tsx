/** What Node and Mine share: the terminal whose lines can be copied, the ways side by side, and the sources. */
import * as React from "react";
import type { Command } from "./lists/commands";
import type { Fact } from "./lists/facts";

/** A link that leaves the site. */
export function Out({ href, children, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children} ↗</a>;
}

/** Where the facts beside it come from: `<Src of={{ memory }} />`. Those of one source share a link, and data-fact has their names. */
export function Src({ of, children, className = "" }: { of: Record<string, Fact>; children?: React.ReactNode; className?: string }) {
  const links = new Map<string, { name: string; ids: string[] }>();
  for (const [id, f] of Object.entries(of)) {
    const had = links.get(f.link);
    if (had) had.ids.push(id); else links.set(f.link, { name: f.of, ids: [id] });
  }
  return (
    <p className={"src " + className}>
      {children}
      {[...links].map(([link, { name, ids }], k) => (
        <React.Fragment key={link}>
          {k ? " · " : null}
          {link[0] === "/" ? <a href={link} data-fact={ids.join(" ")}>{name}</a> : <Out href={link} data-fact={ids.join(" ")}>{name}</Out>}
        </React.Fragment>
      ))}
    </p>
  );
}

/** A line of a terminal: a step, a command, or what is said about one. `run` is the command with a live figure in it. */
export type Line = { step: string } | { c: Command; run?: string } | { out: React.ReactNode };

/** Word by word, because a line would otherwise end after the two dashes of an option too, and somebody types it like that. A word longer than the line may end one after its "=". */
const words = (run: string, own?: string) => run.split(" ").map((word, k) => (
  <React.Fragment key={k}>
    {k ? " " : null}
    <span>
      {(word.match(/[^=]*=|[^=]+/g) ?? []).map((part, n) => (
        <React.Fragment key={n}>
          {n ? <wbr /> : null}
          {own ? part.split(own).map((s, i) => <React.Fragment key={i}>{i ? <mark>{own}</mark> : null}{s}</React.Fragment>) : part}
        </React.Fragment>
      ))}
    </span>
  </React.Fragment>
));

export function Term({ title, lines }: { title: string; lines: Line[] }) {
  const id = React.useId(), box = React.useRef<HTMLDivElement>(null);
  const [done, setDone] = React.useState<{ at: number; copied: boolean } | null>(null);
  React.useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), done.copied ? 1500 : 6000);
    return () => clearTimeout(t);
  }, [done]);

  const copy = async (at: number, run: string) => {
    let copied = true;
    try {
      await navigator.clipboard.writeText(run);
    } catch {
      // the browser does not let the page copy: the reader does it, and finds the command selected
      copied = false;
      const code = box.current?.children[at + 1].querySelector("code");
      if (code) getSelection()?.selectAllChildren(code);
    }
    setDone({ at, copied });
  };

  return (
    <div className="term" ref={box}>
      <div className="tb"><i /><i /><i /><span className="m">{title}</span></div>
      {lines.map((l, k) => {
        if ("step" in l) return <div className="ln step" key={k}>{l.step}</div>;
        if ("out" in l) return <div className="ln out" key={k}><code>{l.out}</code></div>;
        const { run = l.c.run } = l, own = l.run ? undefined : l.c.own;
        return (
          <div className={"ln" + (l.c.file ? " file" : "")} key={k}>
            <code id={`${id}${k}`}>{words(run, own)}</code>
            <button type="button" className="cp" aria-describedby={`${id}${k}`} onClick={() => void copy(k, run)}>
              {done?.at !== k ? "Copy" : done.copied ? "Copied" : "Selected"}
            </button>
          </div>
        );
      })}
      <span className="sr-only" role="status">{!done ? "" : done.copied ? "Copied." : "Your browser does not let the page copy. The command is selected, so you can."}</span>
    </div>
  );
}

export interface Way { id: string; name: string; sub: string }

/**
 * The ways side by side, one at a time. A tab is a link to its way, because all of them stand on the
 * page as long as no script runs.
 */
export function Ways({ label, ways, children }: { label: string; ways: readonly Way[]; children: (id: string) => React.ReactNode }) {
  const [on, setOn] = React.useState(ways[0].id), bar = React.useRef<HTMLDivElement>(null), asked = React.useRef("");
  // an address that names a way opens it, and leads there as soon as it stands
  React.useEffect(() => {
    const to = location.hash.slice(1);
    if (!ways.some((w) => w.id === to)) return;
    asked.current = to;
    setOn(to);
  }, [ways]);
  React.useEffect(() => {
    if (asked.current !== on) return;
    asked.current = "";
    document.getElementById(on)?.scrollIntoView();
  });
  const key = (e: React.KeyboardEvent) => {
    const at = ways.findIndex((w) => w.id === on), last = ways.length - 1;
    const to = ({ ArrowRight: at < last ? at + 1 : 0, ArrowLeft: at ? at - 1 : last, Home: 0, End: last, " ": at } as Record<string, number>)[e.key];
    if (to === undefined || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    setOn(ways[to].id);
    (bar.current?.children[to] as HTMLElement | undefined)?.focus();
  };
  return (
    <>
      <div className="ways" role="tablist" aria-label={label} ref={bar} onKeyDown={key}>
        {ways.map((w) => (
          <a key={w.id} id={`tab-${w.id}`} href={`#${w.id}`} role="tab" aria-selected={w.id === on} aria-controls={w.id} tabIndex={w.id === on ? 0 : -1} onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); setOn(w.id); }}>
            {w.name}<small>{w.sub}</small>
          </a>
        ))}
      </div>
      {ways.map((w) => <div key={w.id} id={w.id} className="way" role="tabpanel" aria-labelledby={`tab-${w.id}`} data-on={w.id === on ? "" : undefined}>{children(w.id)}</div>)}
    </>
  );
}
