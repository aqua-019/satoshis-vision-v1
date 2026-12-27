/**
 * The wind tunnel: the site's own model of a block under load, with the newest blocks as piles of grains. The model is
 * protocols/stressnet-model.ts. Only the time to check a block rests on figures of the upgrade, and those are the page's.
 */
import * as React from "react";
import { observeDrawable } from "@/design/usePageActive";
import { useVisual } from "@/design/VisualContext";
import { cssColor } from "@/design/canvasColor";
import { BLOCK_SEC, CAP_KB, kb, model } from "@/protocols/stressnet-model";
import { cvs, dotg, lin, txt } from "@/stage/draw";
import { rng } from "@/stage/geo";

/** kB in one grain, grains side by side, the blocks that are shown, and the storm that the page opens with. */
const GRAIN = 4, SIDE = 8, BLOCKS = 12, START = 42;

/** The words at a line stand as high over the foot of the drawing as draw() puts the line. */
const at = (k: number): React.CSSProperties => ({ bottom: `calc(50px + (100% - 72px) * ${((k / GRAIN / SIDE) * (9.4 / 300)).toFixed(4)})` });

function draw(c: CanvasRenderingContext2D, w: number, h: number, css: (name: string) => string, storm: number): void {
  const m = model(storm), s = (h - 72) / 300, base = h - 50, pw = 9.2 * s, ph = 9.4 * s, y = (k: number) => base - (k / GRAIN / SIDE) * ph;
  // the stylesheet keeps the drawing wide enough for all of them
  const left = 150 * s, gap = Math.max(SIDE * pw + 6 * s, 59, (w - left - 196 * s) / BLOCKS);
  for (let i = 0; i < BLOCKS; i++) {
    const height = 40000 - i, r = rng(height * 7 + 3), wanted = Math.max(12, m.demandKB * (1 + (r() - 0.5) * 0.36)), full = wanted > CAP_KB, size = Math.min(wanted, CAP_KB), x = left + i * gap;
    for (let g = 0; g < Math.round(size / GRAIN); g++) {
      const row = Math.floor(g / SIDE), over = row * GRAIN * SIDE > m.medianKB;
      dotg(c, x + (g % SIDE) * pw, base - (row + 0.5) * ph, 3.5 * s, full ? (over ? "#FF7A8E" : "#E79BFF") : over ? "#FFB2F6" : "#D98BFF", (0.62 + 0.38 * r()) * (i ? Math.max(0.42, 1 - i * 0.045) : 1));
    }
    txt(c, "#" + height, x - 4, base + 20, css("--tx"), "left", '500 13px "JetBrains Mono"');
    txt(c, kb(size), x - 4, base + 38, css("--mut"), "left", '500 13px "JetBrains Mono"');
  }
  // what waits outside
  const waits = Math.min(900, Math.round((m.backlogKB + m.demandKB * 0.16) / GRAIN)), r = rng(9);
  for (let g = 0; g < waits; g++) {
    const a = r() * 6.283, far = Math.sqrt(r()) * (18 + Math.sqrt(waits) * 2.1), x = (62 + Math.cos(a) * far * 0.8) * s;
    if (x >= 4) dotg(c, x, base + (Math.sin(a) * far - 108) * s, 2.6 * s, m.backlogKB ? "#FF7A8E" : "#D98BFF", 0.35 + 0.5 * r());
  }
  txt(c, "waiting", Math.max(28, 57 * s), base + 20, css("--mut"), "center", '500 13px "JetBrains Mono"');
  for (const [k, colour] of [[CAP_KB, "rgba(255,122,142,.85)"], [m.medianKB, "rgba(255,210,94,.8)"]] as const) lin(c, 0, y(k) - 1, w, y(k) - 1, colour, [5, 6]);
}

/**
 * useDrawing() makes a new canvas for every change of its data, which flickers under a slider. This one keeps its canvas,
 * and it says whether the drawing is wider than its box, so that the keyboard can push it, too.
 */
function useBlocks(storm: number): [React.RefObject<HTMLDivElement>, boolean] {
  const box = React.useRef<HTMLDivElement>(null), now = React.useRef(storm), again = React.useRef(() => {}), [pans, setPans] = React.useState(false);
  const { theme } = useVisual();
  React.useEffect(() => {
    const el = box.current!, pan = el.parentElement!, cv = document.createElement("canvas");
    let gone = false, ro: ResizeObserver | undefined;
    const paint = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (gone || !w || !h) return;
      draw(cvs(cv, w, h), w, h, (name) => cssColor(name, el), now.current);
      setPans(pan.scrollWidth > pan.clientWidth);
    };
    const off = observeDrawable(el, (seen) => {
      if (!seen || ro) return;
      el.append(cv);
      again.current = paint;
      ro = new ResizeObserver(paint);
      ro.observe(el); ro.observe(pan);
      void document.fonts.ready.then(paint);
    });
    return () => { gone = true; again.current = () => {}; off(); ro?.disconnect(); cv.remove(); };
  }, []);
  React.useEffect(() => { now.current = storm; again.current(); }, [storm, theme]);
  return [box, pans];
}

/** `check` is how long it takes to check one kB, in ms, or null when the facts do not say. */
export function Tunnel({ check, children }: { check: number | null; children: React.ReactNode }) {
  const [storm, setStorm] = React.useState(START), [told, tell] = React.useState("");
  const [box, pans] = useBlocks(storm), m = model(storm);
  const say = m.broken ? "More arrives than fits. The rest waits, and fees bid against each other." : m.penaltyPct > 0 ? "It holds. Bigger blocks cost the miner a part of the reward." : "Quiet. Everything fits in the next block.";
  const rows: [string, string, string?][] = [
    ["Next block", kb(m.blockKB)],
    ["Cost to the miner", `${m.penaltyPct.toFixed(m.penaltyPct < 10 ? 1 : 0)}%`, "of the reward"],
    ["Fees", `${m.feeMult.toFixed(1)}×`, "the lowest fee"],
    ["Left waiting", m.broken ? kb(m.backlogKB) : "nothing"],
    ["Time to check it", check === null ? "—" : `${((m.blockKB * check) / 1000).toFixed(1)} s`, check === null ? undefined : `of ${BLOCK_SEC}`],
  ];
  // read out once the slider rests, and nothing before it was moved
  const news = `${say} ${rows.map((r) => r.join(" ")).join(", ")}.`, still = storm === START && !told;
  React.useEffect(() => { if (still) return; const t = setTimeout(tell, 400, news); return () => clearTimeout(t); }, [still, news]);
  return (
    <div className="card tunnel">
      <div className="sh">
        <div><h2 className="t">The wind tunnel</h2><p>Turn up the storm and watch the blocks. One grain is {GRAIN} kB.</p></div>
        <span className="chip model">Model, nothing here was measured</span>
      </div>
      <div className="dial">
        <label htmlFor="storm">Storm</label>
        <input id="storm" type="range" min={0} max={100} value={storm} autoComplete="off" aria-valuetext={`${storm} of 100`} onChange={(e) => setStorm(+e.target.value)} />
        <span className="num" aria-hidden="true">{storm} of 100</span>
      </div>
      <div className="flow">
        <p className="marks"><span style={at(CAP_KB)}>the most a block can hold, {kb(CAP_KB)}</span> <span style={at(m.medianKB)}>median, {kb(m.medianKB)}</span></p>
        <div className="pan" data-wide {...(pans && { tabIndex: 0, role: "group", "aria-label": "Twelve blocks side by side" })}>
          <div ref={box} className="blocks" role="img" aria-label="Twelve blocks built of grains, the newest first, under a line that marks the most a block can hold and one at the median" />
        </div>
      </div>
      <p className="say">{say}</p>
      <ul className="tst">{rows.map(([name, value, of]) => <li key={name}><span className="m">{name}</span><b>{value}</b>{of ? <p>{of}</p> : null}</li>)}</ul>
      <p className="sr-only" role="status">{told}</p>
      {children}
    </div>
  );
}
