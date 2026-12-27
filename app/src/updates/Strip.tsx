/**
 * updates/Strip.tsx — the strip that stays at the top of the page: its sections, the next meeting, and whether the facts are fresh.
 */

import * as React from "react";
import { Out } from "./bits";
import { useNow } from "./clock";
import { day, until } from "./dates";
import { FreshMark } from "./Fresh";
import { SECTIONS } from "./sections";
import { useFacts } from "./useFacts";

/** What stands on the page in this order: the sections, and two parts that have no name in the strip. */
const PARTS = SECTIONS.flatMap(([id]) => (id === "story" ? [id, "wire"] : id === "sources" ? ["ahead", id] : [id]));

/** The section the reader is in: the first one that stands in the window, under the strip. Who reads one of those two is in none. */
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
        setCurrent(PARTS.find((id) => seen.has(id)) ?? null);
      },
      // From the top: a little lower than a link brings a section while the header's row and that bar stand above. From the right:
      // what is at the side.
      { rootMargin: "-232px -50% -10% 0px" },
    );
    for (const id of PARTS) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  return current;
}

/** Whether the reader has begun to scroll. Then the strip makes way for the bar in which the site says that it has no data, which is
 *  as high as this many pixels. */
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
        <NextMeeting />
        <FreshMark />
      </div>
    </div>
  );
}

/** The next meeting that is known: in the static page its day, and then how long it is until it begins. */
function NextMeeting() {
  const { meetings, checkedAt } = useFacts();
  const now = useNow();
  const next = meetings.find((m) => until(Date.parse(m.at), now ?? Date.parse(checkedAt)));
  if (!next) return null;
  const at = Date.parse(next.at);
  return (
    <span className="u-next">
      <Out to={next.href} arrow={false}>
        <span>{next.name}</span> <span>· {now === null ? day(at) : until(at, now)}</span>
      </Out>
    </span>
  );
}
