/**
 * updates/Strip.tsx — the strip that stays at the top of the page: its sections, and whether the facts are fresh.
 */

import * as React from "react";
import { FreshMark } from "./Fresh";
import { SECTIONS } from "./sections";

/** The section the reader is in: the first one that stands in the upper part of the window, under the strip. */
function useCurrent(): string | null {
  const [current, setCurrent] = React.useState<string | null>(null);
  React.useEffect(() => {
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) seen.add(target.id);
          else seen.delete(target.id);
        }
        setCurrent(SECTIONS.find(([id]) => seen.has(id))?.[0] ?? null);
      },
      { rootMargin: "-132px 0px -55% 0px" },
    );
    for (const [id] of SECTIONS) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  return current;
}

export function Strip() {
  const current = useCurrent();
  const names = React.useRef<HTMLElement>(null);
  // Where the names are wider than the strip, the marked one is brought to its middle.
  React.useEffect(() => {
    const nav = names.current;
    const marked = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && marked) nav.scrollLeft = marked.offsetLeft - nav.offsetLeft - (nav.clientWidth - marked.offsetWidth) / 2;
  }, [current]);
  return (
    <div className="u-strip">
      <div className="u-wrap">
        <nav ref={names} aria-label="On this page">
          {SECTIONS.map(([id, name]) => (
            <a key={id} href={`#${id}`} aria-current={id === current || undefined}>
              {name}
            </a>
          ))}
        </nav>
        <FreshMark />
      </div>
    </div>
  );
}
