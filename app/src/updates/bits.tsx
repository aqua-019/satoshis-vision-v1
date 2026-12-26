/**
 * updates/bits.tsx — what every part of the page is made of: a section, a fact and the numbers of its sources, a link out, a
 * fold, and a table.
 */

import * as React from "react";
import type { Fact } from "./facts";
import { Named } from "./Named";
import { address } from "./sources";
import { useSources } from "./useFacts";

export const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/** How high the content of each part stood when the page was left. */
const stood = new Map<string, number>();

/**
 * For a part that has no layout before it comes near the screen: `.u-later` in updates.css. On the way back it stands as high as
 * it did, so that the page is found where it was left.
 */
export function useLater<T extends HTMLElement>(id: string) {
  const box = React.useRef<T>(null);
  useIsoLayoutEffect(() => {
    const part = box.current!;
    if (stood.has(id)) part.style.containIntrinsicHeight = `auto ${stood.get(id)}px`;
    return () => {
      const { paddingTop, paddingBottom } = getComputedStyle(part);
      stood.set(id, part.getBoundingClientRect().height - parseFloat(paddingTop) - parseFloat(paddingBottom));
    };
  }, [id]);
  return box;
}

/** A section waits for its layout as a whole or, `inParts`, only what in it says so: a part inside a part would wait until it is seen. */
export function Section({ id, title, sub, inParts, children }: { id: string; title: string; sub?: React.ReactNode; inParts?: boolean; children: React.ReactNode }) {
  return (
    <section ref={useLater(id)} id={id} className={inParts ? undefined : "u-later"} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {sub && <p className="u-sub">{sub}</p>}
      {children}
    </section>
  );
}

/** The numbers of the sources of one fact, each a link to its line in the list at the end of the page. */
export function Chips({ at, links }: { at: string; links: readonly string[] }) {
  const sources = useSources();
  const named = [...new Set(links)].flatMap((url) => sources.get(url) ?? []);
  return (
    <>
      {named.map(({ url, n, first }, i) => (
        <React.Fragment key={url}>
          {i > 0 && i < named.length - 1 ? " " : "\u00a0" /* the first stays with the last word, and none is left alone */}
          <a className="u-chip" id={first === at ? `c-${n}` : undefined} href={`#s-${n}`} aria-label={`Source ${n}`}>
            {n}
          </a>
        </React.Fragment>
      ))}
    </>
  );
}

/** A fact and its sources. Its first words, up to a colon, say what it is about and stand out. */
export function Said({ at, fact: { text, links } }: { at: string; fact: Fact }) {
  const end = text.indexOf(": ") + 1;
  return (
    <>
      {end > 0 && (
        <b>
          <Named>{text.slice(0, end)}</Named>
        </b>
      )}
      <Named>{text.slice(end)}</Named>
      <Chips at={at} links={links} />
    </>
  );
}

/** A link out of the site, with an arrow unless it is the title of a card. What is no link stays what it is: text. */
export function Out({ to, arrow = true, children }: { to: string | undefined; arrow?: boolean; children: React.ReactNode }) {
  return to && address(to) ? (
    <a href={to} target="_blank" rel="noopener noreferrer">
      {children}
      {arrow && "\u00a0↗"}
    </a>
  ) : (
    <>{children}</>
  );
}

/** The rest of a list, out of sight until the reader asks for it. It opens without a script. */
export function Rest({ all, children }: { all: number; children: React.ReactNode }) {
  return (
    <details className="u-rest">
      <summary>
        <span>Show all {all}</span>
        <span>Show fewer</span>
      </summary>
      {children}
    </details>
  );
}

/** Something beside the list above it, out of sight until the reader asks for it. */
export function More({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="u-more">
      <summary>{label}</summary>
      {children}
    </details>
  );
}

/** A table. On a narrow screen each row is a small block, and the roles keep it a table for a screen reader then. */
export function Table({ name, head, rows }: { name: string; head: readonly string[]; rows: readonly (readonly [id: string, cells: readonly React.ReactNode[]])[] }) {
  return (
    <table className={`u-card u-table ${name}`} role="table">
      <thead role="rowgroup">
        <tr role="row">
          {head.map((title) => (
            <th key={title} role="columnheader" className="u-mono">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map(([id, cells]) => (
          <tr key={id} role="row">
            {cells.map((cell, k) => (
              <td key={k} role="cell">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
