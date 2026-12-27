/** Skyline shows who found the last 240 blocks: a house for each pool, a lit window for each block. Ported from docs/v7-mockups/pages/src/sims/85-skyline.js. */
import * as React from "react";
import { getJSON } from "@/data/http";
import { usePolling } from "@/data/usePolling";
import { useStage } from "@/stage";
import { dotg, lin, txt, useDrawing } from "@/stage/draw";
import type { V3 } from "@/stage/types";
import { R } from "../../../../scripts/routes.mjs";
import { Frame, Label, useStill } from "../frame";
import { Choice, Part, inkOf } from "../parts";
import { rng } from "../random";
import { FIRST, card, colorOf, halves, over, part, picture, plate, read, same, spoken, stand, wallOf, which, type House, type Town } from "./town";

import.meta.glob("./stills/index.ts", { eager: true });

/** The town of the still. */
const THEN = picture(FIRST);

/**
 * The town of the last blocks, asked for once a minute. Until the first answer it is that of 26 Dec 2026, and the
 * card says so. `dark`: nobody answers, and what was said last is older than eight minutes, as on the mempool page.
 */
function useTown(): { town: Town; dark: boolean } {
  const [is, put] = React.useState({ town: FIRST, dark: false }), last = React.useRef(-Infinity);
  usePolling("record", async (signal) => {
    const raw = await getJSON("/api/feeds?src=blockattr", { signal }), now = Date.now(), got = read(raw, now);
    if (got) { last.current = now; put({ town: got, dark: false }); }
    else if (now - last.current > 480_000) put((s) => ({ ...s, dark: true }));
    return !!got;
  });
  return is;
}

export default function Skyline() {
  // where the picture stands it is that of 26 Dec 2026, and so are the names on it and the card. The last blocks are below
  const { town: last, dark } = useTown(), still = useStill(), set = useStage(), town = still ? FIRST : last, m = last.blocks.length;
  const [{ at, join }, put] = React.useState<{ at: House | null; join: boolean }>({ at: null, join: false });
  const { houses, blocks } = town, pick = at && !dark ? houses.findIndex((h) => same(h, at)) : -1, n = blocks.length;
  const data = React.useMemo(() => picture(last), [last]), first = last === FIRST, says = card(dark ? null : town, pick, join, still || first);
  const then = dark ? "" : !still ? (!first ? "" : join || pick >= 0 ? `The blocks are ${town.when}, until the last ones come.` : "The last ones are on their way.")
    : join ? "The picture stands still and shows them side by side." : pick < 0 && !first ? `${which(last)} ${m === 1 ? "is" : "are"} below.` : "";
  // it is lit when these are the last ones. Where they stay those of a day, it names the day
  const day = still || !(dark || first) ? town.when : null;
  const up = +(join && !dark && !still && town.pools.length > 1), shown = still ? THEN : data;
  React.useEffect(() => set({ join: up, pick: pick < 0 ? -9 : pick, dark: +dark }));

  const front = (i: number, f: number): V3 => { const s = stand(shown, i, up); return [s.x, s.foot + (s.roof - s.foot) * f, s.z + 27]; };

  return (
    <Frame
      id="skyline" scene={() => import("./scene")} data={data} title={<>Who builds <em>the tallest?</em></>} card={360}
      chips={<span className={dark || town.when ? "chip" : "chip on"}>{day ? `Blocks ${day}` : n === 1 ? "The last block" : `The last ${n} blocks`}</span>} past={dark || join} aloud={false}
      over={dark ? null : (
        <>
          {/* the card is taller there, and would cover half of the name at the left end */}
          {houses.map((h, i) => (
            <Label key={i} at={still ? over(THEN, i) : `h${i}`} x={-0.5} y={-1} dx={still && join && i === 8 ? 44 : 0} style={{ textAlign: "center", color: wallOf(h) }}>{plate(h)}<span>{h.n}</span></Label>
          ))}
          {still ? null : <Label at="half" y={-1.2} style={{ color: "#FF9AAA" }}>half of all blocks</Label>}
        </>
      )}
      spots={dark ? undefined : {
        label: "The houses of the pools",
        list: houses.map((h, i) => ({ at: front(i, 0.5), name: spoken(h), on: i === pick })),
        pick: (i) => put({ at: i === pick && !join ? null : houses[i], join: false }),
        find: (x, y, v) => {
          let near = 44, k = -9;
          houses.forEach((_, i) => {
            const a = v.project(front(i, 0)), t = v.project(front(i, 1)), d = a ? Math.abs(x - a[0]) : near;
            if (a && t && d < near && y > t[1] - 14 && y < a[1] + 6) { near = d; k = i; }
          });
          return k;
        },
      }}
      say={
        <>
          <b>{says.head}</b>
          {says.text || then ? <p>{`${says.text} ${then}`.trim()}</p> : null}
        </>
      }
      score={<>{says.fig[0]}<b>{says.fig[1]}</b>{says.fig[2]}</>}
      dock={<Choice label="What if" list={["As it is", "The two largest join"]} at={+join} pick={(i) => put({ at: null, join: i === 1 })} />}
    >
      <Part
        title={<>One after <em>the other</em></>}
        text={dark ? "A grain for each of the last blocks, in the order in which they were found. They light up when the list of who found them answers again."
          : `${last !== town ? which(last) : `The same ${m === 1 ? "block" : `${m} blocks`}`} ${m === 1 ? "as a grain" : "in the order in which they were found, a grain for each"}. A full one is proven by the key that the pool gives out, a half one is only named on the pool’s own website, and an empty one is not known.`}
      >
        <Order town={last} dark={dark} />
      </Part>
      <Part title={<>How many <em>have half?</em></>}>
        <div className="two3">
          <Shares town={last} dark={dark} />
          <div>
            <b style={{ font: "italic 500 27px/1.12 var(--voice)" }}>What he could do, and what not</b>
            <p className="mut" style={{ marginTop: 10 }}>Whoever has more than half can keep payments out for a while and take back his own. He can’t take your coins, can’t make any, and can’t see into a payment.</p>
            <p className="mut" style={{ marginTop: 12 }}>Any miner can leave his pool at any time. In P2Pool there is no owner to leave: each miner builds his own blocks. <a href={R.OPERATE_MINE}>Mine</a></p>
          </div>
        </div>
      </Part>
    </Frame>
  );
}

const PHONE = "(max-width: 699px)";
const onPhone = (f: () => void) => { const m = matchMedia(PHONE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };

function Order({ town: { blocks }, dark }: { town: Town; dark: boolean }) {
  const row = React.useSyncExternalStore(onPhone, () => matchMedia(PHONE).matches, () => false) ? 24 : 60, count = (...how: string[]) => blocks.filter((b) => how.includes(b[2])).length;
  const box = useDrawing([blocks, dark, row], (c, W) => {
    const g = W / row, r = g * 0.32;
    blocks.forEach(([, name, how], i) => {
      const x = ((i % row) + 0.5) * g, y = (Math.floor(i / row) + 0.5) * g, color = colorOf(name);
      if (dark) return dotg(c, x, y, g * 0.2, "#8F86A8", 0.42);
      c.globalAlpha = 1;
      if (how === "proven") { c.shadowColor = color; c.shadowBlur = 8; dotg(c, x, y, r, color); c.shadowBlur = 0; return; }
      c.strokeStyle = color; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * 0.94, 0, 6.3); c.stroke();
      if (how === "claimed") { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 1.5708, 4.7124); c.fill(); }
    });
  });
  return (
    <div
      ref={box} className="cv" role="img" style={{ aspectRatio: `${row} / ${Math.ceil(blocks.length / row)}` }}
      aria-label={dark ? "Dark grains: the list of who found the blocks doesn’t answer." : `${blocks.length} grains in the colours of the pools, the oldest first: ${count("proven")} are full, ${count("claimed")} half and ${count("nobody", "disputed", "form")} empty.`}
    />
  );
}

function Shares({ town, dark }: { town: Town; dark: boolean }) {
  const { pools, blocks } = town, all = blocks.length, [big, what] = halves(dark ? null : town);
  const box = useDrawing([pools, all, dark], (c, W, _, css) => {
    const r = rng(2);
    let x = 0;
    if (!dark) for (const { name, n } of pools) {
      const w = (n / all) * W, color = colorOf(name);
      for (let i = 0; i < w * 2.4; i++) dotg(c, x + r() * Math.max(1, w - 3), 46 + r() * 46, 1.5, color, 0.35 + 0.6 * r());
      c.font = "500 14px Geist";
      if (w > 70 && c.measureText(name).width < w - 4) txt(c, name, x + 2, 114, inkOf(css, 0.75), "left", c.font);
      x += w;
    }
    lin(c, W / 2, 18, W / 2, 134, "rgba(255,107,127,.9)", [3, 4]);
    txt(c, "half", W / 2 + 8, 28, "#FF9AAA");
  });
  return (
    <div>
      <div className="big3"><b>{big}</b><span>{what}</span></div>
      <div
        ref={box} className="cv" role="img" style={{ height: 150 }}
        aria-label={dark ? "A line at one half, and no shares beside it." : `The shares of the pools laid end to end, with a line at one half${2 * blocks.filter((b) => b[1]).length > all ? "" : ", which they do not pass"}: ${pools.map((p) => `${p.name} ${part(p.n, all)}`).join(", ") || "none is known"}.`}
      />
    </div>
  );
}
