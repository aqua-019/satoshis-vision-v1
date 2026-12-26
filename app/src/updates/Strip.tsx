/**
 * updates/Strip.tsx — the strip that stays at the top of the page: its sections, and whether the facts are fresh.
 */

import * as React from "react";
import { FreshMark } from "./Fresh";
import { SECTIONS } from "./sections";

/** The section the reader is in: the first one that stands in the window, under the strip. */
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
      { rootMargin: "-176px 0px -10% 0px" }, // so far down a link brings a section while the site's own bar stands above
    );
    for (const [id] of SECTIONS) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  return current;
}

/** Whether the reader has begun to scroll. Then the strip makes way for the site's own bar, which is as high as this many pixels. */
function useAway(at: React.RefObject<HTMLElement>): boolean {
  const [away, setAway] = React.useState(false);
  React.useEffect(() => {
    const main = at.current?.closest("main");
    if (!main) return;
    const look = () => setAway(main.scrollTop > 44);
    look();
    main.addEventListener("scroll", look, { passive: true });
    return () => main.removeEventListener("scroll", look);
  }, [at]);
  return away;
}

export function Strip() {
  const current = useCurrent();
  const names = React.useRef<HTMLElement>(null);
  const away = useAway(names);
  // Where the names are wider than the strip, the marked one is brought to its middle.
  React.useEffect(() => {
    const nav = names.current;
    const marked = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && marked) nav.scrollLeft = marked.offsetLeft - nav.offsetLeft - (nav.clientWidth - marked.offsetWidth) / 2;
  }, [current]);
  return (
    <div className="u-strip" data-away={away || undefined}>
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
