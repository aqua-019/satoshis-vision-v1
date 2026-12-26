/**
 * The same payment, flat: one cell is one byte, 88 to a row and 64 on a narrow screen. The byte that is
 * pointed at, tapped or walked to says what it is and to which part it belongs, and the list under the map
 * lights one kind of byte at a time.
 *
 * It draws on a canvas of its own and not with useDrawing, which begins with an empty box each time its
 * data change. Here they change with every move of the pointer.
 */
import * as React from "react";
import { cvs } from "@/stage/draw";
import { ASK, HUE, KIND, VALUE, whole } from "./parts";
import { DRAWN, KINDS } from "./bytes";

const ALL = KIND.length, HINT = `Point at a byte, tap one, or walk through all ${whole(ALL)} with the arrow keys.`;
const COUNT = KINDS.map((_, k) => KIND.filter((is) => is === k).length);
/** Where each run of one kind begins, for Page Up and Page Down. */
const RUNS = KIND.flatMap((k, i) => (k === KIND[i - 1] ? [] : [i]));

/** The stylesheet says how high the map is, and so how many cells stand in a row. */
const grid = (w: number, h: number) => { const per = w > h * 2 ? 88 : 64, s = w / per; return { per, s, row: s * 1.437 }; };

const says = (i: number) => {
  const [name, part] = KINDS[KIND[i]];
  return `Byte ${whole(i + 1)} of ${whole(ALL)}. Its value is ${VALUE[i]}${DRAWN.includes(KIND[i]) ? ", a random number in place of the real one" : ""}. ${name}. ${ASK[part]}.`;
};

/**
 * The map without scripts: a dash for each byte. The real ones are as bright as they are high, in four steps;
 * the random ones have no value to show, and all look alike.
 */
const PLAIN = (() => {
  const look = (i: number) => `stroke="${HUE[KINDS[KIND[i]][1]]}" opacity="${DRAWN.includes(KIND[i]) ? 0.62 : [0.35, 0.55, 0.75, 0.95][VALUE[i] >> 6]}"`;
  const lines = new Map<string, string>();
  for (let i = 0, n = 1; i < ALL; i += n) {
    for (n = 1; (i + n) % 88 && i + n < ALL && look(i + n) === look(i); n++);
    lines.set(look(i), `${lines.get(look(i)) ?? ""}M${i % 88} ${Math.floor(i / 88)}h${n}`);
  }
  return `<svg viewBox="-.13 -.36 88 17.81" preserveAspectRatio="none" fill="none" stroke-width=".516" stroke-dasharray=".742 .258" aria-hidden="true">${[...lines].map(([l, d]) => `<path ${l} d="${d}"/>`).join("")}</svg>`;
})();

/** Without scripts no byte can be asked. The colours say the most of it. */
const STILL = '<style>.p-tech .read,.p-tech .draw>div{display:none}.p-tech .bytes{aspect-ratio:88/25.6}</style><p class="told">The colour of a byte says to which part it belongs, and the list under the map says what it is.</p>';

export function Flat({ say }: { say: (s: string) => void }) {
  const box = React.useRef<HTMLDivElement>(null), paint = React.useRef(() => {}), last = React.useRef(0);
  const [at, setAt] = React.useState<number | null>(null);
  const [kept, keep] = React.useState<number | null>(null), [over, hover] = React.useState<number | null>(null);
  const lit = at === null ? over ?? kept : KIND[at];

  paint.current = () => {
    // once the reader has gone to another page, the map is out of it before its watcher is
    const el = box.current, w = el?.clientWidth, h = el?.clientHeight, cv = el?.querySelector("canvas");
    if (!cv || !w || !h) return;
    const c = cvs(cv, w, h), { per, s, row } = grid(w, h);
    const cell = (i: number, d: number, r: number) => { c.beginPath(); c.roundRect((i % per) * s + s / 2 - d, Math.floor(i / per) * row + s / 2 - d, 2 * d, 2 * d, r); };
    for (let i = 0; i < ALL; i++) {
      c.fillStyle = HUE[KINDS[KIND[i]][1]];
      if (lit !== null && lit === KIND[i]) { c.globalAlpha = 0.2; cell(i, s * 0.56, s * 0.3); c.fill(); }
      c.globalAlpha = lit === null || lit === KIND[i] ? 0.3 + (0.7 * VALUE[i]) / 255 : 0.1;
      cell(i, s * 0.371, s * 0.172); c.fill();
    }
    if (at === null) return;
    c.globalAlpha = 1; c.strokeStyle = "#fff"; c.lineWidth = 2; cell(at, s * 0.371 + 2.5, s * 0.172 + 2); c.stroke();
  };
  React.useEffect(() => {
    const el = box.current!, cv = document.createElement("canvas"), ro = new ResizeObserver(() => paint.current());
    cv.setAttribute("aria-hidden", "true");
    el.append(cv); ro.observe(el);
    return () => { ro.disconnect(); cv.remove(); };
  }, []);
  React.useEffect(() => paint.current(), [lit, at]);

  const go = (i: number | null) => { if (i !== null) last.current = i; setAt(i); };
  const find = (e: React.PointerEvent | React.MouseEvent): number | null => {
    const b = box.current!.getBoundingClientRect(), { per, s, row } = grid(b.width, b.height);
    const x = Math.floor((e.clientX - b.left) / s), y = Math.round((e.clientY - b.top - s / 2) / row), i = y * per + x;
    return x < 0 || x >= per || i < 0 || i >= ALL ? null : i;
  };
  const walk = (e: React.KeyboardEvent) => {
    const el = box.current!, { per } = grid(el.clientWidth, el.clientHeight), i = at ?? last.current;
    const to: Record<string, number | undefined> = {
      ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + per, ArrowUp: i - per, Home: 0, End: ALL - 1,
      PageDown: RUNS.find((n) => n > i) ?? ALL - 1, PageUp: [...RUNS].reverse().find((n) => n < i) ?? 0,
    };
    const next = to[e.key];
    if (next === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    go(Math.min(ALL - 1, Math.max(0, next)));
  };
  const press = (k: number) => {
    const off = kept === k, [name, part] = KINDS[k];
    go(null);
    keep(off ? null : k);
    say(off ? "All bytes are equally bright again." : `${name}: these ${COUNT[k]} bytes stand out${DRAWN.includes(k) ? ", random ones in place of the real" : ""}. ${ASK[part]}.`);
  };

  return (
    <>
      <p className="read" aria-hidden="true">
        {lit === null ? HINT : (
          <>
            {at === null ? <b>{COUNT[lit]} bytes</b> : <><b>Byte {whole(at + 1)}</b> <span>value {VALUE[at]}</span></>}{DRAWN.includes(lit) ? <span className="chip model">Model</span> : null}
            <span><i style={{ background: HUE[KINDS[lit][1]] }} />{KINDS[lit][0]}</span> <em>{ASK[KINDS[lit][1]]}</em>
          </>
        )}
      </p>
      <noscript dangerouslySetInnerHTML={{ __html: STILL }} />
      <div
        ref={box} className="bytes" tabIndex={0} role="slider" aria-label={`The ${whole(ALL)} bytes of the payment, in their order`}
        aria-valuemin={1} aria-valuemax={ALL} aria-valuenow={(at ?? last.current) + 1} aria-valuetext={says(at ?? last.current)}
        onPointerMove={(e) => { if (e.pointerType !== "touch") go(find(e)); }} onClick={(e) => go(find(e))}
        onPointerLeave={(e) => { if (e.pointerType !== "touch" && document.activeElement !== box.current) go(null); }}
        onFocus={() => { if (at === null) go(last.current); }} onBlur={() => go(null)} onKeyDown={walk}
      >
        <noscript dangerouslySetInnerHTML={{ __html: PLAIN }} />
      </div>
      <ul className="leg">
        {KINDS.map(([name, part], k) => (
          <li key={name}>
            <button
              type="button" aria-pressed={kept === k} style={{ "--c": HUE[part] } as React.CSSProperties} onClick={() => press(k)}
              onPointerEnter={(e) => { if (e.pointerType !== "touch") { go(null); hover(k); } }} onPointerLeave={() => hover(null)}
            >
              <i aria-hidden="true" /><b>{COUNT[k]}</b> <span>{name}<span className="sr-only">. {ASK[part]}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
