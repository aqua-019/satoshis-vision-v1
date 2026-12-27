/**
 * One canvas for the whole site: whose picture is on it, when it moves and when it rests.
 *
 * It is made in the browser and belongs to nobody. The stage that is open takes it in, the same
 * element with the same context, and lets go of it when its page goes. Below it lies the stage's
 * still, which is all there is with reduced motion, saved data, no WebGL2 or a lost context. In those
 * cases neither engine nor scene is fetched, and the pins hang on the places written beside the still.
 */
import { getDeviceTier, prefersReducedMotion, prefersSaveData } from "@/design/deviceTier";
import { governorScale, resetFrameBudgetBaseline, sampleFrameBudget } from "@/design/useAnimationClock";
import { observeDrawable } from "@/design/usePageActive";
import type { Lens } from "./camera";
import type { Act, Engine, Make } from "./engine";
import { TALL, stepBack, stillOf, type Pose } from "./stills";
import type { Place, V3, View } from "./types";

export interface Pinned { at: string; el: HTMLElement; g?: SVGGElement; d?: string }

/** A stage that stands in a page. */
export interface Open {
  id: string;
  box: HTMLElement;
  /** Holds the still, and the canvas over it. */
  live: HTMLElement;
  leads: SVGSVGElement;
  /** What scrolls past a long stage. */
  run: HTMLElement | null;
  pins: Set<Pinned>;
  load: () => Promise<{ default: Make }>;
  data: unknown;
  onFrame?: (v: View, place: Place) => void;
  make?: Make;
  busy?: boolean;
  /** Its scene, built with these data and waiting until the old grains are gone. */
  next?: { a: Act; data: unknown };
  /** Its scene failed: the still stays, and nothing is tried again. */
  spent?: boolean;
  dials?: Record<string, number>;
}

declare global {
  interface Window {
    /**
     * For take-stills.mjs, set before the page loads: a stage draws one picture at its scene's `still`,
     * with `pr` pixels for one CSS pixel and the camera `back` times as far, and says in __stills how.
     * `data`: what verify-stage has it draw in place of the page's own, by the id of the stage.
     */
    __still?: { pr: number; back?: number; data?: Record<string, unknown> };
    __stills?: Record<string, Omit<Pose, "src"> & { t?: number; data?: string }>;
  }
}

/** Seconds: the old grains fly apart, they build the new picture, a still turns into the moving picture. */
const APART = 0.44, BUILD = 1.05, SETTLE = 1.6;
/** How long a scene that was left is kept, so that the next page can take it over once it has loaded. */
const KEEP_MS = 1000;

let cv: HTMLCanvasElement | null = null, gl: WebGL2RenderingContext | null = null;
let asked: Promise<Engine> | null = null, engine: Engine | null = null;
let dead = false;

let cur: Open | null = null;                         // the stage that is open
let act: Act | null = null, own: Open | null = null; // the scene on the canvas, and whose it is
let phase: "" | "apart" | "build" | "settle" = "", k = 0, inn = 1, zoom = 1, over = 1;
let t = 0, last = -1, raf = 0, slow = 0, q = 1, scroll = 0;
let seen = false, flies = false, bare = false, gone = 0;
let dials: Record<string, number> = {}, turned = dials;

/** Stills only. */
export const quiet = (): boolean => dead || prefersReducedMotion() || prefersSaveData();
/** What useStage() gives to a page: numbers for the scene's `state`. Nothing renders. */
export const dial = (set: Record<string, number>): void => { Object.assign(dials, set); };

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2);
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function canvas(): boolean {
  if (gl || dead) return !dead;
  cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  gl = cv.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  cv.addEventListener("webglcontextlost", () => { dead = true; drop(); pose(); });
  dead = !gl;
  return !dead;
}

/** Engine and scene. Neither is fetched without WebGL2. A download that failed is tried again by the next page. */
async function fetchBoth(load: Open["load"]): Promise<[Engine, Make] | null> {
  if (!canvas()) return null;
  asked ??= import("./engine").then((m) => m.default(gl!));
  asked.then((e) => { engine = e; }, () => { asked = null; });
  const [e, m] = await Promise.all([asked, load()]);
  return [e, m.default];
}

/** One picture beside the stage. */
export async function photo(load: Open["load"], data: unknown, w: number, h: number, pr: number): Promise<string | null> {
  const got = await fetchBoth(load);
  if (!got || dead) return null;
  try { return await got[0].photo(got[1], data, w, h, pr, !!window.__still); } finally { if (!cur) got[0].rest(); }
}

/** The text is on the screen, the still has come, and the browser has a moment. */
const settled = (el: HTMLElement) => new Promise<void>((done) => {
  const idle = () => { if (typeof requestIdleCallback === "function") requestIdleCallback(() => done(), { timeout: 800 }); else setTimeout(done, 60); };
  let n = 0;
  const look = () => {
    // the frame after the next one may be asked for before the first one is on the screen; the browser says when it is
    if (++n < 2 || (n < 90 && !performance.getEntriesByName("first-contentful-paint").length)) return void requestAnimationFrame(look);
    const img = el.querySelector("img");
    if (!img || img.complete) return idle();
    img.addEventListener("load", idle, { once: true });
    img.addEventListener("error", idle, { once: true });
  };
  requestAnimationFrame(look);
});

/** Engine and scene come once the stage is seen. The picture is built while the old one falls apart, and stands once that is gone. */
async function begin(r: Open): Promise<void> {
  if (r.busy || r.spent || dead) return;
  r.busy = true;
  try {
    if (!r.make) {
      if (!engine) await settled(r.live);
      if (cur !== r) return;
      r.make = (await fetchBoth(r.load))?.[1];
      if (!r.make) return;
    }
    if (cur === r && own !== r && !r.next) {
      const data = window.__still?.data?.[r.id] ?? r.data, a = await engine!.act(r.make, data);
      if (cur !== r || dead) return a.free();
      r.next = { a, data };
    }
    if (r.next && phase !== "apart") enter(r);
  } catch (e) { fail(r, e); } finally { r.busy = false; }
}

function enter(r: Open): void {
  const { a, data } = r.next!;
  r.next = undefined;
  act = a; own = r; turned = dials; t = a.scene.still; k = 0; last = -1;
  // out of the dark the grains build the picture; out of its still it goes on where the still is
  phase = window.__still ? "" : bare ? "build" : "settle"; bare = false;
  over = larger(r);
  if (cv!.parentNode !== r.live) r.live.append(cv!);
  frame(0);
  cv!.classList.add("on");
  go();
  if (r.data !== data && !window.__still) a.again(r.data).catch((e) => fail(r, e));
}

const poseOf = (r: Open): Pose | undefined => { const s = stillOf(r.id); return s && (matchMedia(TALL).matches && s.tall ? s.tall : s.wide); };

/** The still covers its stage, so it is cut on two sides and larger than the canvas draws it: by this much. */
function larger(r: Open): number {
  const p = poseOf(r), w = r.live.clientWidth, h = r.live.clientHeight;
  return p && w && h ? ((Math.max(w / p.w, h / p.h) * p.h) / h) * (stepBack(w, h) / (p.back ?? 1)) : 1;
}

const say = (r: Open, e: unknown) => console.error(`stage ${r.id}: ${e instanceof Error ? e.message : String(e)}`);

/** One line in the console, and the still. The next page tries again. */
function fail(r: Open, e: unknown): void {
  r.spent = true; say(r, e);
  if (cur !== r) return;
  drop(); pose();
}

/** The scene on the canvas is given back, and the canvas leaves the page. */
function drop(): void {
  halt(); act?.free(); act = own = null; phase = ""; bare = false;
  cv?.classList.remove("on"); cv?.remove();
}

function go(): void {
  if (raf || !act || !seen || window.__still) return;
  last = -1; resetFrameBudgetBaseline(); raf = requestAnimationFrame(tick);
}
function halt(): void { cancelAnimationFrame(raf); raf = 0; }

function tick(now: number): void {
  raf = requestAnimationFrame(tick);
  sampleFrameBudget(now);
  const gap = last < 0 ? 0 : (now - last) / 1000;
  last = now;
  // the governor takes a gap of more than 250 ms for a rest, so a picture that slow is turned down here
  slow = gap > 0.25 ? slow + 1 : 0;
  q = Math.min(q, slow > 2 ? 0.343 : steps());
  try { frame(Math.min(gap, 0.4)); } catch (e) { fail(cur!, e); }
}
/** The governor's 1 to 0.5, in the mockup's steps of 0.7: each step is a new canvas, so they are few. */
const steps = () => 0.7 ** Math.round((1 - governorScale()) * 6);

function frame(dt: number): void {
  const r = cur!, a = act!, w = r.live.clientWidth, h = r.live.clientHeight, apart = phase === "apart", one = window.__still;
  if (!w || !h) return;
  const most = (getDeviceTier() === "low" ? 0.9 : innerWidth < 900 ? 1.4 : 3.2) * 1e6 * q;
  const pr = one?.pr ?? Math.min(devicePixelRatio || 1, Math.sqrt(most / (w * h))), W = Math.round(w * pr), H = Math.round(h * pr);
  if (cv!.width !== W || cv!.height !== H) { cv!.width = W; cv!.height = H; }
  t += dt; k += dt;
  const f = clamp(k / (apart ? APART : phase === "build" ? BUILD : SETTLE));
  if (apart) inn = 1 - ease(f);
  else { inn = phase === "build" ? ease(f) : 1; zoom = phase === "settle" ? over + (1 - over) * ease(f) : 1; scroll = scrolled(r); }
  const m = { t, w, h, scroll, moving: !one, pr, inn, zoom, back: one?.back };
  let lens: Lens;
  try { lens = a.draw(m, turned); } catch (e) {
    if (!apart) throw e;
    // the scene of the page that was left cannot do without it: its grains are gone sooner, and that is all
    say(own!, e); return landed(r);
  }
  if (f === 1) { if (apart) return landed(r); phase = ""; }
  if (apart) return;
  const place: Place = (n) => a.scene.places?.[n]?.(t) ?? null;
  hang(r, { t, w, h, scroll, moving: m.moving, project: (p) => { const s = lens.proj(p[0], p[1], p[2]); return s ? [s[0], s[1]] : null; } }, place);
  r.leads.style.opacity = inn < 1 ? String(inn) : "";
  if (one) (window.__stills ??= {})[r.id] = { t, w, h, back: one.back ?? stepBack(w, h), M: [...lens.M], places: Object.fromEntries(Object.keys(a.scene.places ?? {}).map((n) => [n, place(n)])) };
}

/** The old grains are gone. If the new scene is not there within two frames, its still stands meanwhile. */
function landed(r: Open): void {
  halt(); act!.free(); act = own = null; phase = ""; bare = true;
  if (r.next) return enter(r);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!bare || cur !== r) return;
    bare = false; cv!.classList.remove("on"); pose();
  }));
  void begin(r);
}

function scrolled(r: Open): number {
  if (!r.run) return 0;
  const a = r.run.getBoundingClientRect(), b = r.box.getBoundingClientRect(), way = a.height - b.height;
  return way > 0 ? clamp((b.top - a.top) / way) : 0;
}

/** Pins and labels while the still stands: its camera, its places, and how the still is cut. */
function pose(): void {
  const r = cur;
  if (!r || (act && own === r) || phase) return;
  const p = poseOf(r), M = p?.M, w = r.live.clientWidth, h = r.live.clientHeight;
  const project = (v: V3): [number, number] | null => {
    if (!p || !M || !w) return null;
    const c = M[3] * v[0] + M[7] * v[1] + M[11] * v[2] + M[15], z = Math.max(w / p.w, h / p.h) / 2;
    if (c < 1) return null;
    return [w / 2 + ((M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12]) / c) * p.w * z, h / 2 - ((M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13]) / c) * p.h * z];
  };
  r.leads.style.opacity = "";
  hang(r, { t: stillOf(r.id)?.t ?? 0, w, h, scroll: scrolled(r), moving: false, project }, (n) => p?.places?.[n] ?? null);
}

let due = 0;
const follow = () => { due ||= requestAnimationFrame(() => { due = 0; pose(); }); };
/** While the picture moves, each frame asks how far a long stage is scrolled. While its still stands, the scrolling itself has to say so. */
function heed(on: boolean): void {
  const how = { capture: true, passive: true };
  document.removeEventListener("scroll", follow, how); cancelAnimationFrame(due); due = 0;
  if (on) { document.addEventListener("scroll", follow, how); follow(); }
}

const NS = "http://www.w3.org/2000/svg";
const px = (n: number) => n.toFixed(1);

/** The line from each pin to its point, as the mockup draws it, and then the page's own labels. */
function hang(r: Open, v: View, place: Place): void {
  const o = r.box.getBoundingClientRect();
  const all = [...r.pins].map((q) => ({ q, b: q.el.getBoundingClientRect(), at: place(q.at) }));
  for (const { q, b, at } of all) {
    const s = at && v.project(at);
    q.el.toggleAttribute("data-off", !at);
    if (!q.g) { q.g = document.createElementNS(NS, "g"); q.g.append(document.createElementNS(NS, "path"), document.createElementNS(NS, "circle")); q.g.children[1].setAttribute("r", "3.2"); r.leads.append(q.g); }
    q.g.style.display = s ? "" : "none";
    if (!s) continue;
    const L = b.left - o.left, T = b.top - o.top, mid = Math.min(Math.max(s[0], L + 12), L + b.width - 12);
    const ax = s[0] < L ? L : s[0] > L + b.width ? L + b.width : mid;
    const ay = ax === mid && s[0] >= L && s[0] <= L + b.width ? (s[1] < T ? T : T + b.height) : T + Math.min(24, b.height / 2);
    const ex = s[0] - ax, mx = Math.abs(ex) > 40 ? ax + Math.sign(ex) * Math.min(Math.abs(ex) * 0.45, 60) : ax;
    const d = `M${px(ax)} ${px(ay)}L${px(mx)} ${px(ay)}L${px(s[0])} ${px(s[1])}`;
    if (d === q.d) continue;
    q.d = d; q.g.children[0].setAttribute("d", d);
    q.g.children[1].setAttribute("cx", px(s[0])); q.g.children[1].setAttribute("cy", px(s[1]));
  }
  r.onFrame?.(v, place);
}

let ro: ResizeObserver | undefined;
const watch = () => (ro ??= new ResizeObserver(pose));

export function hold(pins: Set<Pinned>, p: Pinned): () => void {
  pins.add(p); watch().observe(p.el);
  return () => { pins.delete(p); watch().unobserve(p.el); p.g?.remove(); };
}

/** The page's data are new. The scene is built again, if it stands already. */
export function tell(r: Open, data: unknown): void {
  if (r.data === data || JSON.stringify(r.data) === JSON.stringify(data)) return;
  r.data = data;
  if (own === r) act!.again(data).catch((e) => fail(r, e));
}

/** A stage is there. What it gives back is called when it goes. */
export function open(r: Open): () => void {
  clearTimeout(gone);
  cur = r; seen = false; q = steps(); slow = 0;
  dials = { ...r.dials, ...dials };
  const still = quiet();
  let off = () => {};
  // calls pose() before the next paint, and not sooner: only then has React given the page its refs for onFrame
  watch().observe(r.box);
  if (still) drop();
  else {
    if (own === r) turned = dials;
    else if (act && flies) {
      // the old picture comes along, and goes on from where it is: it may just be building or falling apart
      const y = 1 - inn;
      k = APART * (y < 0.5 ? Math.cbrt(y / 4) : 1 - Math.cbrt((1 - y) / 4));
      phase = "apart"; r.leads.style.opacity = "0"; r.live.append(cv!);
      // nobody sees it, because the page opened further down: then it is not kept for later
      gone = window.setTimeout(() => { if (phase === "apart" && !raf) { drop(); pose(); if (seen) void begin(r); } }, KEEP_MS);
    } else drop();
  }
  if (!still || r.run) off = observeDrawable(r.live, (on) => {
    seen = on;
    if (r.run) heed(on);
    if (!on) return halt();
    if (!still) { void begin(r); go(); }
  });
  return () => {
    off(); heed(false); watch().unobserve(r.box);
    r.next?.a.free(); r.next = undefined;
    if (cur !== r) return;
    flies = raf > 0 && cv!.getBoundingClientRect().bottom > 80;
    halt(); cur = null; r.dials = dials; dials = {};
    clearTimeout(gone);
    gone = window.setTimeout(() => { drop(); engine?.rest(); }, KEEP_MS);
  };
}
