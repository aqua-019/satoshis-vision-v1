/** landing/Doors.tsx — the three doors. What is drawn in them is in still.ts, or comes from the stage of the first screen. */
import * as React from "react";
import { Link } from "react-router-dom";
import type { FeedStatusMap } from "@/data/feed-status";
import { Arrow, Old } from "./bits";
import { day } from "./dates";
import type { DoorFacts } from "./door-facts";
import { full, type Figures } from "./figures";
import * as page from "./names";
import { COMMITS, TREE_FROM, TREE_UNTIL } from "./tree-data";

export interface Canvases {
  mempool: HTMLCanvasElement | null;
  updates: HTMLCanvasElement | null;
  tree: HTMLCanvasElement | null;
  river: HTMLCanvasElement | null;
}

const Swatch = ({ of }: { of?: string }) => <i className={of ? "h-sw" : "h-sw h-open"} style={of ? { background: of } : undefined} />;

interface DoorProps {
  id: string;
  to: string;
  name: string;
  text: string;
  go: string;
  meta: React.ReactNode;
  canvas: (el: HTMLCanvasElement | null) => void;
  children: React.ReactNode;
}
const Door = ({ id, to, name, text, go, meta, canvas, children }: DoorProps) => (
  <Link className="h-door" id={`door-${id}`} to={to} data-hm-door={id}>
    <div className="h-art">
      <canvas ref={canvas} width="640" height="380" aria-hidden="true" />
      {children}
    </div>
    <div className="h-in">
      <h3>{name}</h3>
      <p>{text}</p>
      <span className="h-meta">{meta}</span>
      <span className="h-to">
        {go} <Arrow />
      </span>
    </div>
  </Link>
);

interface DoorsProps {
  readonly status: FeedStatusMap;
  readonly f: Figures;
  readonly door: DoorFacts;
  readonly canvases: React.MutableRefObject<Canvases>;
}
const DoorsOnly: React.ForwardRefRenderFunction<HTMLElement, DoorsProps> = ({ status, f, door, canvases }, ref) => {
  const put = React.useMemo(() => {
    const of = (name: keyof Canvases) => (el: HTMLCanvasElement | null) => void (canvases.current[name] = el);
    return { mempool: of("mempool"), updates: of("updates"), tree: of("tree") };
  }, [canvases]);
  return (
    <section className="h-sec" id="doors" aria-labelledby="h-doors" ref={ref}>
      <span className="h-eyebrow">Three doors</span>
      <h2 id="h-doors">Where to go from here</h2>
      <div className="h-doors">
        <Door
          id="mempool"
          to={page.mempool.to}
          name={page.mempool.name}
          text="The next block as it fills, the last blocks as they settle, and any transaction you want to follow."
          go={`Open the ${page.mempool.name.toLowerCase()}`}
          canvas={put.mempool}
          meta={
            <>
              <b>{f.pool}</b> tx waiting · next block <b>{f.fill}</b> full <Old keys={["mempool", "network", "blocks"]} status={status} />
            </>
          }
        >
          <span className="h-lab h-tl">
            pool · <b>{f.pool}</b> tx · <b>{f.poolSize}</b>
          </span>
          <span className="h-lab h-tr">last 6 blocks</span>
          <span className="h-lab h-bl">
            <Swatch of="#b4591a" />
            slow
            <Swatch of="#ffbd61" />
            normal
            <Swatch of="#fff1dc" />
            fast
          </span>
          <span className="h-lab h-br h-opt h-grains">1 grain · 100 bytes</span>
        </Door>
        <Door
          id="updates"
          to={page.updates.to}
          name={page.updates.name}
          text="FCMP++, Carrot and Jamtis: what the developers have decided, what is still open, and who said so."
          go="Read where the upgrade stands"
          canvas={put.updates}
          meta={
            <>
              Fork date: <b data-hm="fork">{door.fork}</b> · facts checked daily
            </>
          }
        >
          <span className="h-lab h-tl">
            <b data-hm="choices">{door.done + door.lean + door.open}</b> choices in the plan
          </span>
          <span className="h-lab h-tr h-opt">keystone · the fork date</span>
          <span className="h-lab h-bl">
            <Swatch of="#ff6600" />
            <b data-hm="done">{door.done}</b> decided
            <Swatch of="#ffbd61" />
            <b data-hm="lean">{door.lean}</b> leaning
            <Swatch />
            <b data-hm="open">{door.open}</b> open
          </span>
        </Door>
        <Door
          id="tree"
          to={page.tree.to}
          name={page.tree.name}
          text="Twelve years of Monero's code as one growing tree. Every merge is a twig, every source a root."
          go={`Walk ${page.tree.name.toLowerCase()}`}
          canvas={put.tree}
          meta={
            <>
              Since <b>{day(TREE_FROM)}</b> · counted {day(TREE_UNTIL)}
            </>
          }
        >
          <span className="h-lab h-bl h-yr" data-hm-tree="year">
            {TREE_UNTIL.slice(0, 4)}
          </span>
          <span className="h-lab h-br" data-hm-tree="commits">
            {`${full(COMMITS)} commits`}
          </span>
          <span className="h-lab h-tr h-grains">1 dot · 1 commit</span>
        </Door>
      </div>
    </section>
  );
};
export const Doors = React.memo(React.forwardRef(DoorsOnly));
