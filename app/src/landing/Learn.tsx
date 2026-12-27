/** landing/Learn.tsx — for a reader who is new: Monero's story on one river, four ways in, and Node and Mine. */
import * as React from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import { Arrow, useNear } from "./bits";
import { stopsOf, type DoorFacts } from "./door-facts";
import type { Canvases } from "./Doors";
import * as page from "./names";
import { count, hues } from "./river-built";

const KEY = [["monero", "Monero"], ["rules", "Rules and delistings"], ["both", "Both coins"], ["bitcoin", "Bitcoin"]] as const;

const lower = (s: string) => s.toLowerCase();

const strip = () => import("./RiverStrip");
/** The build waits for the river's names, and so they are in the static page. */
const Built = React.lazy(strip);
/**
 * The river. The browser leaves the names as it finds them in the static page, where they lead to their stops without a script, and takes them over
 * when the reader is near. So nobody waits for that script who does not come this far.
 */
function River({ door, canvases }: { door: DoorFacts; canvases: React.MutableRefObject<Canvases> }) {
  const water = React.useRef<HTMLCanvasElement | null>(null);
  const near = useNear(water);
  const [Names, setNames] = React.useState<Awaited<ReturnType<typeof strip>>["default"]>();
  React.useEffect(() => {
    if (!near) return;
    strip().then((m) => {
      // the names are new elements now: whoever was on one of them by the keyboard is on the same one again
      const on = document.activeElement?.closest(".h-river a")?.getAttribute("href");
      flushSync(() => setNames(() => m.default));
      if (on) document.querySelector<HTMLElement>(`.h-river a[href="${on}"]`)?.focus({ preventScroll: true });
    }, () => {});
  }, [near]);
  const put = React.useCallback((el: HTMLCanvasElement | null) => void (water.current = canvases.current.river = el), [canvases]);
  return (
    <div className="h-river">
      <canvas className="h-water" ref={put} aria-hidden="true" />
      {import.meta.env.SSR ? (
        <div>
          <React.Suspense fallback="loading…">
            <Built door={door} water={water} />
          </React.Suspense>
        </div>
      ) : Names ? (
        <div key="names">
          <Names door={door} water={water} />
        </div>
      ) : (
        <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
      )}
    </div>
  );
}

export const Learn = React.memo(function Learn({ door, canvases }: { door: DoorFacts; canvases: React.MutableRefObject<Canvases> }) {
  const stops = stopsOf(count, door);
  const cards = [
    {
      kind: "History",
      title: "From Bitcoin's first block to private money",
      text: "The journey in ten chapters: where privacy went missing, and how Monero put it back.",
      go: "Read the story",
      to: page.journey.to,
    },
    {
      kind: page.timeline.name,
      title: `${stops} stops on one river`,
      text: "Upgrades, delistings, attacks and laws, from 2008 to today.",
      go: `Open the ${lower(page.timeline.name)}`,
      to: page.timeline.to,
    },
    {
      kind: `Monero, in ${page.chapters} chapters`,
      title: [page.origin.name, ...[page.tech, page.legality, page.attacks].map((p) => lower(p.name))].join(", "),
      text: "Short chapters you can read in any order, ending with the bottom line.",
      go: `Start with ${page.origin.name}`,
      to: page.origin.to,
    },
    {
      kind: "Hands on",
      title: `${page.simulators} simulators`,
      text: "Rings, stealth addresses and Dandelion++, run in the browser. Each one says MODEL.",
      go: page.simulate.name,
      to: page.simulate.to,
    },
  ];
  return (
    <section className="h-sec" id="learn" aria-labelledby="h-learn">
      <span className="h-eyebrow">{page.learn.name}</span>
      <div className="h-head">
        <h2 id="h-learn">New to Monero? Start with the story</h2>
        <p className="h-key">
          {KEY.map(([kind, name]) => (
            <span key={kind}>
              <i style={{ color: hues[kind] }} />
              {name}
            </span>
          ))}
        </p>
      </div>
      <River door={door} canvases={canvases} />
      <p className="h-foot">
        <span>
          <span className="h-point">Point at a light to read it. Press, and you stand there on the river.</span>
          <span className="h-press">Press a light, and you stand there on the river.</span>
        </span>
        <Link className="h-to" to={page.timeline.to}>
          Walk the whole river: {stops} stops <Arrow />
        </Link>
      </p>
      <div className="h-cards">
        {cards.map((card) => (
          <Link key={card.kind} className="h-card" to={card.to}>
            <span className="h-k">{card.kind}</span>
            <b>{card.title}</b>
            <span>{card.text}</span>
            <span className="h-to">
              {card.go} <Arrow />
            </span>
          </Link>
        ))}
      </div>
      <div className="h-quick">
        <Link to={page.node.to}>
          <b>{page.node.name}</b>
          <span>The only version of this that needs no trust at all.</span>
        </Link>
        <Link to={page.mine.to}>
          <b>{page.mine.name}</b>
          <span>RandomX on a CPU, four platforms.</span>
        </Link>
      </div>
    </section>
  );
});
