/**
 * The frame of a simulator: a stage with one scene, a card that says what just happened, a dock with the
 * controls, the parts below, and the way to the other twenty.
 * Ported from docs/v7-mockups/pages/src/sims/05-frame.js.
 *
 *   <Frame id="decoy" scene={() => import("./scene")} title={<>Which one <em>is real?</em></>} wide={9}
 *     say={<><b>One of these 16 is yours.</b><p>…</p></>} score="No guess yet"
 *     dock={<><Btn pri onClick={again}>Cast again</Btn> <Choice … /></>}
 *   >
 *     <Part title=… text=… side=…>…</Part>
 *   </Frame>
 *
 * The controls and the parts are in parts.tsx. What a control changes in the picture goes through
 * `useStage()`, as on every page.
 */
import * as React from "react";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";
import { Stage, useStage, type Place, type StageProps, type V3, type View } from "@/stage";
import { clamp } from "@/stage/geo";
import { quiet } from "@/stage/host";
import { stillOf } from "@/stage/stills";
import { SIMS } from "./list";
import { Model, More, hueOf } from "./more";

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/* With reduced motion, saved data or no WebGL2 there is one picture, that of the first moment, and where its scripts do not come as well. */
let stands = false;
const told = new Set<() => void>();
const listen = (f: () => void) => { told.add(f); return () => { told.delete(f); }; };
/** True where the picture stands still and shows the first moment, whatever the reader does. */
export const useStill = (): boolean => React.useSyncExternalStore(listen, () => stands, () => false);

/** A point of the scene, or the name of one of its `places`. */
type At = V3 | string;

interface Hung { el: HTMLElement; at: At; x: number; y: number; dx: number; dy: number; apart: number }
/** The labels of a stage, its name, and how high those that were just rendered stand on its still. */
const Hangs = React.createContext<{ all: Set<React.MutableRefObject<Hung | null>>; stage: string; high: Map<string, number> } | null>(null);

/** Where a point stands on the wide still, in its pixels from the middle. */
function onStill(stage: string, at: At): [number, number] | null {
  const s = stillOf(stage)?.wide, v = typeof at === "string" ? s?.places?.[at] : at, M = s?.M;
  if (!s || !v || !M) return null;
  const to = (j: number) => M[j] * v[0] + M[j + 4] * v[1] + M[j + 8] * v[2] + M[j + 12], c = to(3);
  return c < 1 ? null : [Math.round((to(0) / c) * (s.w / 2)), Math.round((to(1) / c) * (s.h / -2))];
}
/** A pixel of the still on a screen of 1440 by 900. */
const PX = 0.9;

/**
 * Words that follow a point of the picture. `x` and `y` move them by parts of their own size (-0.5 and -1:
 * they stand in the middle above it), `dx` and `dy` by pixels. With `apart` they are left out where they
 * would stand nearer than so many pixels, up or down, to the ones before. On a phone there are none.
 * `style` is for what the mockup writes into the label itself: a colour, `textAlign`, a larger size. A
 * `span` in it is its small second line. What fades there is there or not here, because half of a colour
 * cannot be read: a place that is null hides its label.
 * Until a script moves them, page.css has them where the point is on the still.
 */
export function Label({ at, x = 0, y = 0, dx = 0, dy = 0, apart = 0, className = "lab", style, children }: Partial<Omit<Hung, "el" | "at">> & { at: At; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const { all, stage, high } = React.useContext(Hangs)!, el = React.useRef<HTMLSpanElement>(null), rec = React.useRef<Hung | null>(null);
  const p = onStill(stage, at), key = String(at), before = [...high].filter(([k]) => k !== key).pop(), on = p && !(before && Math.abs(p[1] - before[1]) * PX < apart);
  if (on) high.set(key, p[1]);
  useIsoLayoutEffect(() => { rec.current = { el: el.current!, at, x, y, dx, dy, apart }; });
  useIsoLayoutEffect(() => { all.add(rec); return () => { all.delete(rec); }; }, [all]);
  return (
    <span ref={el} className={className} data-on={on ? "" : undefined} style={{ ...style, "--x": p?.[0], "--y": p?.[1], transform: `translate(calc(${x * 100}% + ${dx}px), calc(${y * 100}% + ${dy}px))` } as React.CSSProperties}>{children}</span>
  );
}

/** Things in the picture that can be picked: by pointer and finger the nearest one, by keyboard one after the other. */
export interface Spots {
  /** What they are together. */
  label: string;
  /** `name` is read out. `on` gives one the colour of what was looked for. */
  list: readonly { at: At; name: string; on?: boolean }[];
  pick: (k: number) => void;
  /** How near the pointer has to come, in pixels. */
  far?: number;
  /** For things that are no points: the one at x, y of the stage, or -9. */
  find?: (x: number, y: number, v: View) => number;
}

export interface FrameProps<D> extends Pick<StageProps<D>, "scene" | "data" | "onFrame"> {
  /** What `?p=` says, and the name of the folder. Its stage is called `sim-<id>`, and that of the page's own, Time tide, `sim`. */
  id: string;
  title: React.ReactNode;
  /** The most that the title may be wide: the number that the mockup has before `ch`. */
  wide?: number;
  /** In place of "Model, not live data". */
  chips?: React.ReactNode;
  /** <Label>s and <Pin>s. */
  over?: React.ReactNode;
  spots?: Spots;
  /** What just happened. It is read out when it changes, so every button changes it, if only for the ear (`sr-only`). */
  say: React.ReactNode;
  /** A line of figures below it, read out with it. */
  score?: React.ReactNode;
  /** The same line for a figure that runs by itself, which would be read out all the time. */
  running?: React.ReactNode;
  /** False while the card changes by itself: then only what follows a control is read out. */
  aloud?: boolean;
  /** Width of the card in pixels. */
  card?: number;
  dock: React.ReactNode;
  /** The card has gone on from the first moment: where the picture stands still, it steps back. */
  past?: boolean;
  /** The parts below. */
  children?: React.ReactNode;
}

/**
 * To the scene goes `set.hv`: the number of the spot that the pointer or the keyboard is on, or -9.
 */
export function Frame<D = undefined>({ id, scene, data, onFrame, title, wide = 10, chips, over, spots, say, score, running, aloud = true, card, dock, past, children }: FrameProps<D>) {
  const play = React.useRef<HTMLDivElement>(null), bar = React.useRef<HTMLDivElement>(null);
  const [labels] = React.useState(() => new Set<React.MutableRefObject<Hung | null>>());
  const cut = React.useRef(false), last = React.useRef<[View, Place] | null>(null), stand = React.useRef<([number, number] | null)[]>([]);
  const [tab, setTab] = React.useState(0), [asked, ask] = React.useState(0);
  const still = useStill(), set = useStage(), n = spots?.list.length ?? 0, stage = id === "decoy" ? "sim" : `sim-${id}`;

  const hang = (v: View, place: Place) => {
    last.current = [v, place];
    const is = !v.moving && (quiet() || cut.current), see = (at: At) => { const p = typeof at === "string" ? place(at) : at; return p && v.project(p); };
    const move = (el: HTMLElement, s: [number, number], own = "") => { el.style.transform = `${own}translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px)`; };
    let before = -Infinity;
    for (const { current: l } of labels) {
      if (!l) continue;
      const s = see(l.at), on = s && !(Math.abs(s[1] - before) < l.apart);
      l.el.toggleAttribute("data-on", !!on);
      if (!on) continue;
      before = s[1];
      l.el.style.left = l.el.style.top = "0";
      move(l.el, [s[0] + l.dx, s[1] + l.dy], l.x || l.y ? `translate(${l.x * 100}%, ${l.y * 100}%) ` : "");
    }
    stand.current = spots?.list.map((p) => see(p.at)) ?? [];
    stand.current.forEach((s, k) => {
      const el = bar.current?.children[k] as HTMLElement | undefined;
      if (!el) return;
      // one that is outside the picture waits at its edge, so that the keyboard comes to it as well
      const [x, y] = s ?? [v.w / 2, v.h / 2], off = s && x < 0 ? "left" : s && x > v.w ? "right" : !s || y < 0 || y > v.h ? "out" : null;
      el.style.visibility = "visible";
      if (off !== el.getAttribute("data-off")) off ? el.setAttribute("data-off", off) : el.removeAttribute("data-off");
      move(el, [clamp(x, 22, v.w - 22), clamp(y, 22, v.h - 22)]);
    });
    if (is !== stands) { stands = is; told.forEach((f) => f()); }
    onFrame?.(v, place);
  };
  /** Hangs all again on a picture that stands, with what the page has now. */
  const again = React.useRef(() => {});
  /** Where the scene or the engine does not come, the ground keeps the still and does not tell the page. */
  const load: typeof scene = () => {
    const both = Promise.all([scene(), import("@/stage/engine")]);
    both.catch(() => { cut.current = true; if (play.current) again.current(); });
    return both.then(([made]) => made);
  };
  // where there is no WebGL2 the ground finds it out after the page is there, and keeps the still without a word
  React.useEffect(() => {
    let id = 0;
    const look = (active: boolean) => {
      window.clearInterval(id);
      if (active) id = window.setInterval(() => {
        const stuck = cut.current || quiet();
        if (stuck) again.current();
        if (stuck || last.current?.[0].moving) window.clearInterval(id);
      }, 400);
    };
    look(isPageActive());
    const off = onPageActiveChange(look);
    return () => { off(); window.clearInterval(id); };
  }, []);
  // a picture that stands is not drawn again, so what hangs on it is moved when the page has changed
  useIsoLayoutEffect(() => {
    again.current = () => { const l = last.current; if (l && !l[0].moving) hang(...l); };
    again.current();
  });

  const under = (e: React.MouseEvent): number => {
    const v = last.current?.[0];
    if (!spots || !v || (e.target as Element).closest(".dock, .dcard, .pin, a, button")) return -9;
    const b = e.currentTarget.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (spots.find) return spots.find(x, y, v);
    let k = -9, far = spots.far ?? 44;
    stand.current.forEach((s, i) => { const d = s ? Math.hypot(s[0] - x, s[1] - y) : far; if (d < far) { far = d; k = i; } });
    return k;
  };
  const used = () => { if (!aloud) ask((i) => i + 1); };
  React.useEffect(() => {
    if (!asked) return;
    const t = window.setTimeout(() => ask(0), 1500);
    return () => window.clearTimeout(t);
  }, [asked]);
  const pick = (k: number) => { used(); spots!.pick(k); };
  const point = (k: number) => { play.current!.toggleAttribute("data-near", k >= 0); set({ hv: k }); };
  const step = (e: React.KeyboardEvent) => {
    const to = ({ ArrowRight: tab + 1, ArrowDown: tab + 1, ArrowLeft: tab - 1, ArrowUp: tab - 1, Home: 0, End: n - 1 } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    (bar.current!.children[(to + n) % n] as HTMLElement).focus();
  };

  return (
    <div style={hueOf(id)}>
      <div
        ref={play} className="play" data-still={still || undefined} data-past={(still && past) || undefined}
        {...(spots ? {
          onPointerMove: (e: React.PointerEvent) => { if (e.pointerType !== "touch") point(under(e)); },
          onPointerLeave: () => point(-9),
          onClick: (e: React.MouseEvent) => { const k = under(e); if (k >= 0) pick(k); },
        } : {})}
      >
        <Stage id={stage} scene={load} data={data} onFrame={hang}>
          <div className="crumb" />
          <h1 id="page-title" className="t" style={{ maxWidth: `${+(wide * 0.57).toFixed(2)}em` }}><span className="sr-only">{SIMS.find((s) => s.id === id)!.name}: </span>{title}</h1>
          <div className="chips">{chips ?? <Model />}<span className="chip stands">Still picture</span></div>
          <Hangs.Provider value={{ all: labels, stage, high: new Map() }}>{over}</Hangs.Provider>
          {spots ? (
            <div ref={bar} className="spots" role="toolbar" aria-label={spots.label} onKeyDown={step}>
              {spots.list.map((s, k) => (
                <button
                  key={k} type="button" aria-label={s.name} data-on={s.on || undefined} tabIndex={k === Math.min(tab, n - 1) ? 0 : -1}
                  onClick={() => pick(k)} onFocus={() => { setTab(k); set({ hv: k }); }} onBlur={() => set({ hv: -9 })}
                />
              ))}
            </div>
          ) : null}
          <div className="dcard" style={card ? { width: card } : undefined} aria-live={aloud || asked ? "polite" : "off"} aria-atomic="true">
            <div className="d-say">{say}</div>
            {score || running ? <div className="num d-sc" aria-live={running ? "off" : undefined}>{running ?? score}</div> : null}
          </div>
          <div className="dock" onClickCapture={used} onChangeCapture={used}>{dock}</div>
        </Stage>
      </div>
      <div className="wrap">{children}<More at={id} /></div>
    </div>
  );
}
