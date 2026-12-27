/* The words on the tree: boxes, names, years. What could stand there follows from how near the eye is. The most important is placed
   first, and nothing is placed on another word or on a panel. The numbers are the mockup's (docs/v7-mockups/tree.html). */

import type { Boxes, Detail } from "./boxes.ts";
import { count, stateOf } from "./boxes.ts";
import type { Point } from "./camera.ts";
import { AHEAD, itemKey, type Facts } from "./facts.ts";
import { same, type Thing, type Things } from "./pick.ts";
import type { Scene } from "./scene.ts";
import { clamp } from "./time.ts";
import { esc } from "./words.ts";

type Rect = [left: number, top: number, right: number, bottom: number];
type Kind = "box" | "plate" | "year" | "pill";
/** Something that wants to stand at a point: how much it matters, and what it says. */
interface Wish { key: string; x: number; y: number; weight: number; kind: Kind; say: () => [look: string, html: string] }
interface Label { el: HTMLElement; look: string; html: string; w: number; h: number; fresh: boolean; side: number; on: boolean }

/** What is picked, and what the pointer is over. */
export interface Held { pin: Thing | null; hover: Thing | null; /** no example stands on a phone once somebody has touched the tree */ touched: boolean }

const CELL = 28, OVER = 180; // from this weight on a box stands even where there is no room
const meet = (a: Rect, b: Rect): boolean => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export function openLabels({ scene, F, things, boxes, held, stage, layer, signal }: {
  scene: Scene; F: Facts; things: Things; boxes: Boxes; held: Held; stage: HTMLElement; layer: HTMLElement; signal: AbortSignal;
}) {
  const { eye, shape, where, clock } = scene, pool = new Map<string, Label>();
  const $ = (s: string): HTMLElement => layer.querySelector<HTMLElement>(s)!;
  const [lines, points] = layer.querySelectorAll<SVGPathElement>(".t-leads path");
  const [free, rail, time] = [".t-free", ".t-rail", ".t-time"].map($), head = stage.querySelector<HTMLElement>(".t-head")!, bar = $(".t-top");
  const panels = [...layer.querySelectorAll<HTMLElement>(".t-panel")], keys = $(".t-keys"); // these are seen while a keyboard has its focus on the tree

  /* The examples beside the whole tree are the record's own choice. */
  const examples = F.show.map((code): Thing => {
    const kind = code[0] as Thing["ty"], id = code.slice(2);
    return things.of(kind, kind === "l" ? F.limbs.findIndex((L) => L.id === id) : kind === "b" ? F.items.findIndex((it) => itemKey(it) === id) : kind === "t" ? F.tags.findIndex((t) => t.t === id) : +id);
  });

  /* ---------- what is covered ---------- */
  let walls: Rect[] = [], floor = 0, ceiling = 54, left = 16, right = 0, under = 0, sheet = false, stale = true;
  function measure(): void {
    const narrow = stage.clientWidth <= 820, open = panels.filter((p) => !p.hidden), box = (e: HTMLElement): Rect => [e.offsetLeft - 4, e.offsetTop - 4, e.offsetLeft + e.offsetWidth + 4, e.offsetTop + e.offsetHeight + 4];
    const lowest = keys.offsetHeight ? keys : time;
    walls = [head, bar, rail, time, lowest, ...open].map(box);
    [floor, ceiling, under] = [lowest.offsetTop, free.offsetTop - (narrow ? 42 : 6), head.offsetTop + head.offsetHeight];
    [left, right] = [16, rail.offsetLeft - 12];
    if (!narrow) {
      for (const p of open) {
        if (p.offsetLeft < 100) left = p.offsetLeft + p.offsetWidth + 12;
        else right = Math.min(right, p.offsetLeft - 12);
      }
    }
    sheet = narrow && open.length > 0;
    const pin = pool.get("pin");
    if (pin) pin.fresh = true; // how high it can be follows from the stage
    labels.renew();
  }

  /** Writes what a wish says, unless that stands there already. Its size is read one frame later: by then the browser has laid it
      out, and is not made to do it once more for each. */
  function label({ key, say }: Wish): Label {
    const [look, html] = say();
    let o = pool.get(key);
    if (!o) {
      const el = document.createElement("div");
      $(key === "pin" ? ".t-pin" : ".t-labels").append(el);
      pool.set(key, (o = { el, look: "", html: "", w: 0, h: 0, fresh: true, side: -1, on: false }));
    }
    if (o.look !== look || o.html !== html) {
      Object.assign(o, { look, html, fresh: true });
      o.el.className = `t-lb ${look}${o.on ? " on" : ""}`;
      o.el.innerHTML = html;
    }
    return o;
  }

  /* ---------- what could stand there ---------- */
  function wishes(T: number): Wish[] {
    const { W, H, px, near, right: across, middle } = eye, narrow = W <= 820, all: Wish[] = [], seen = new Set<string>();
    const on = (at: Point | null, edge: number): [number, number] | null => {
      const p = at && eye.see(at.x, at.y, at.z);
      return p && p[0] > -edge && p[0] < W + edge && p[1] > -edge && p[1] < H + edge ? [p[0], p[1]] : null;
    };
    const wish = (key: string, at: [number, number] | null, weight: number, kind: Kind, say: Wish["say"]): void => {
      if (at) all.push({ key, x: at[0], y: at[1], weight, kind, say });
    };
    const box = (key: string, x: Thing, edge: number, weight: number, detail: Detail): void => {
      const at = on(things.at(x, T), edge), name = `${x.ty}${x.id}:${x.ev ?? ""}`;
      if (!at || seen.has(name)) return;
      seen.add(name);
      wish(key, at, weight, "box", () => {
        const b = boxes.of(x, T, detail), html = boxes.html(b, detail);
        return key === "pin" ? [`t-box ${b.look} pin`, `<div>${html}</div>`] : [`t-box ${b.look}`, html];
      });
    };
    if (!scene.on.boxes || sheet) return all;

    if (held.pin) box("pin", held.pin, 0, 200, 2);
    if (held.hover && !same(held.hover, held.pin)) box("hover", held.hover, 0, 190, 1);
    F.limbs.forEach((L, i) => {
      if (L.born > T || seen.has(`l${i}:`) || (L.release && (near < 2.5 || L.release.tags.length < 10)) || (L.sapling !== undefined && near < 1.6)) return;
      const about = F.repos[L.id];
      wish(`l${i}`, on(where.tip(i, T), 0), L.trunk ? 120 : L.release ? 70 : 100, "plate", () => ["t-plate", esc(L.name) + (near >= 1.5 && !narrow && about ? `<small>${esc(about.role)}</small>` : "")]);
    });
    if (!narrow || near >= 1.3) {
      F.hoops.forEach(({ y, t }, i) => {
        if (t > T + AHEAD || (near < 1.5 && y % 2 && t <= F.now)) return;
        const [a, b, c] = shape.spots.y.subarray(i * 3);
        wish(`y${y}`, on({ x: a + across[0] * 38, y: b, z: c + across[2] * 38 }, 0), t > T ? 58 : 52, "year", () => [`t-year${t > T ? " fut" : ""}`, String(y)]);
      });
    }
    if (scene.on.room && near < 2.4 && !narrow) {
      for (const s of shape.shells) if (s.t > T && s.t <= T + AHEAD) wish(`s${s.y}`, on({ x: -across[0] * s.r, y: s.h, z: -across[2] * s.r }, 0), 56, "plate", () => ["t-plate fut", `Room by the end of ${s.y}`]);
    }
    if (near < 2.2) {
      if (!narrow || !held.touched) examples.forEach((x, i) => box(`x${i}`, x, -30, (narrow ? 150 : 90) - i, 0));
    } else {
      for (const it of F.items) {
        if (!it.named && px < 7) continue;
        const at = on(where.twig(it.id, T), -20), twig = `b${it.id}:`;
        if (!at || seen.has(twig) || Math.hypot(at[0] - middle[0], at[1] - middle[1]) > Math.min(W, H) * 0.6) continue;
        const weight = (it.named ? 70 : 30) + (it.hot ? 8 : 0) + (it.st && T >= it.tE! ? 0 : 4) + Math.min(6, (count(shape.commits[it.id], T) + count(shape.comments[it.id], T)) * 0.1);
        if (px < 3 && !it.hot) wish(`i${it.id}`, at, weight, "pill", () => [`t-pill ${stateOf(it, T)}`, typeof it.n === "number" ? `#${it.n}` : esc(it.n.slice(0, 22))]);
        else box(`i${it.id}`, { ty: "b", id: it.id, from: it.tO, till: 1e9 }, -20, weight, 0);
      }
      if (px >= 4) for (const t of F.tags) if (t.tt <= T) box(`t${t.id}`, things.of("t", t.id), -20, t.tt > F.now - 60 ? 66 : 50, 0);
      for (const w of F.out) if (w.tt <= T) box(`w${w.id}`, things.of("w", w.id), -20, 62, 0);
      for (const u of F.upgrades) if (u.tt <= T) box(`u${u.id}`, things.of("u", u.id), -20, 60, 0);
      if (px >= 3) for (const r of F.roots) wish(`r${r.id}`, on(things.at(things.of("r", r.id), T), -10), 35, "plate", () => ["t-plate root", esc(r.name) + (px >= 5 && r.sub ? `<small>${esc(r.sub)}</small>` : "")]);
    }
    if (near >= 1.15 && (near < 2.2 || px < 3)) for (const g of F.groups) wish(`g${g.id}`, on(things.at(things.of("g", g.id), T), -10), 34, "plate", () => ["t-plate root", esc(g.name)]);
    return all.sort((a, b) => b.weight - a.weight);
  }

  /* ---------- where it stands ---------- */
  /** How much of the tree lies in each cell of the stage: boxes keep off the wood where they can. */
  function wood(T: number, all: Wish[]): (r: Rect) => number {
    const { W, H, px } = eye, wide = Math.ceil(W / CELL) + 1, high = Math.ceil(H / CELL) + 1, cells = new Uint8Array(wide * high);
    const cell = (x: number, y: number): number => (x >= 0 && x < W && y >= 0 && y < H ? ((y / CELL) | 0) * wide + ((x / CELL) | 0) : -1);
    F.limbs.forEach((L, i) => {
      if (L.born > T || L.release) return;
      for (let s = 0, end = where.length(i, T); s < end; s += Math.max(8, 10 / px)) {
        const at = where.along(i, s), p = eye.see(at.x, at.y, at.z), c = p ? cell(p[0], p[1]) : -1;
        if (c >= 0) cells[c] = L.trunk ? 14 : 3;
      }
    });
    for (const { kind, x, y } of all) {
      const c = kind === "box" ? cell(x, y) : -1;
      if (c >= 0) cells[c] = Math.max(cells[c], 4);
    }
    return ([l, t, r, b]) => {
      let sum = 0;
      for (let y = Math.max(0, (t / CELL) | 0); y <= Math.min(high - 1, (b / CELL) | 0); y++) for (let x = Math.max(0, (l / CELL) | 0); x <= Math.min(wide - 1, (r / CELL) | 0); x++) sum += cells[y * wide + x];
      return sum;
    };
  }
  /** The places a label can take beside its point, the best first. */
  function places({ kind, key, x, y }: Wish, w: number, h: number): [number, number][] {
    if (kind === "year") return [[x + 4, y - h / 2]];
    if (kind === "plate") return [[x + 10, y - h - 8], [x - w - 10, y - h - 8], [x - w / 2, y - h - 12], [x + 12, y + 8], [x - w - 12, y + 8]];
    if (kind === "pill") return [[x + 8, y - h / 2], [x - w - 8, y - h / 2], [x - w / 2, y - h - 8], [x - w / 2, y + 8]];
    if (key[0] === "x") { // the examples stand in two columns at the sides
      const top = (at: number): number => (at === left && left <= 20 ? under + 10 : ceiling + 10), columns = x < eye.middle[0] ? [left, right - w] : [right - w, left];
      return columns.flatMap((at) => [0, -1, 1, -2, 2, -3, 3].map((n): [number, number] => [at, clamp(y - h / 2 + n * (h * 0.55 + 8), top(at), floor - h - 14)]));
    }
    return [
      ...[28, 84, 150, 230].flatMap((g): [number, number][] => [[x + g, y - h / 2], [x - g - w, y - h / 2], [x + g * 0.7, y - h - g * 0.6], [x - g * 0.7 - w, y - h - g * 0.6], [x + g * 0.7, y + g * 0.6], [x - g * 0.7 - w, y + g * 0.6]]),
      [x - w / 2, y - h - 30], [x - w / 2, y + 30],
    ];
  }

  /** For what has to stand and has no place beside its point: the nearest one along the edges of what is taken, clear of the point
      if it can be. Where there is no room at all, it stands between the panels. */
  function edge({ x, y }: Wish, w: number, h: number, taken: Rect[]): Rect {
    const { W, H } = eye, rect = (l: number, t: number): Rect => [l, t, l + w + 10, t + h + 10];
    const ls = [left - 5, right - w - 5, ...taken.flatMap((q) => [q[2], q[0] - w - 10])], ts = [y - h / 2 - 5, ceiling, ...taken.flatMap((q) => [q[3], q[1] - h - 10])];
    let best = rect(clamp(x + 28, left, Math.max(left, right - w)) - 5, clamp(y - h / 2, ceiling + 4, Math.max(ceiling + 6, floor - h - 12)) - 5), least = 1e9;
    for (const r of ls.flatMap((l) => ts.map((t) => rect(l, t)))) {
      if (r[0] < 2 || r[2] > W - 2 || r[1] < ceiling || r[3] > H - 4 || taken.some((q) => meet(r, q))) continue;
      const off = Math.hypot(Math.max(r[0] - x, x - r[2], 0), Math.max(r[1] - y, y - r[3], 0)), price = off + (off < 1 ? W : 0) + Math.abs(r[1] + h / 2 - y) / 100;
      if (price < least) [least, best] = [price, r];
    }
    return best;
  }

  function lay(): void {
    for (const [key, o] of pool) {
      if (!o.fresh) continue;
      [o.w, o.h, o.fresh] = [o.el.offsetWidth, o.el.offsetHeight, false];
      const text = o.el.firstElementChild!; // a story with more lines than there is room for can be scrolled
      if (key === "pin") text.classList.toggle("long", text.scrollHeight > text.clientHeight + 1);
    }
    const { T } = clock, { W, H, near } = eye, narrow = W <= 820, all = wishes(T), taken = walls.slice(), used = new Set<string>();
    if (keys.hidden !== (narrow && !!held.pin)) keys.hidden = !keys.hidden; // there is no room for both there
    const most = narrow ? 1 : (near < 2.2 ? 5 : 4) + (W < 1300 ? 0 : 2);
    if (narrow) { // there the box is a sheet over the time panel, and the names keep clear of it
      const i = all.findIndex((c) => c.kind === "box");
      if (i > 0) all.unshift(...all.splice(i, 1));
    }
    let cost: ((r: Rect) => number) | null = null, stand = 0, news = 0, lost = 0, [leads, ends] = ["", ""];
    for (const c of all) {
      const isBox = c.kind === "box";
      // The more there was no place for, the more new ones are written at once: it is over in a few frames.
      if (isBox && stand + news >= most + (stand < most && !pool.get(c.key)?.w ? lost : 0) && (c.weight < OVER || narrow)) continue;
      const o = label(c), { w, h } = o;
      if (!w) { // a new one stands from the next frame on
        if (isBox) news++;
        continue;
      }
      let at: Rect | null = null, side = -1;
      if (narrow && isBox) [at, side] = [[11, floor - h - 15, 21 + w, floor - 5], 0];
      else {
        let least = 1e9;
        for (const [i, [x, y]] of places(c, w, h).entries()) {
          const r: Rect = c.kind === "year" ? [x - 2, y - 1, x + w + 2, y + h + 1] : [x - 5, y - 5, x + w + 5, y + h + 5];
          if (r[0] < 2 || r[2] > W - 2 || r[1] < ceiling || r[3] > H - 4 || taken.some((q) => meet(r, q))) continue;
          const price = (isBox ? (cost ??= wood(T, all))(r) * 1.4 + i * 0.55 : i) - (i === o.side ? (isBox ? 3.5 : 0.6) : 0);
          if (price < least) [least, at, side] = [price, r, i];
          if (!isBox && i === o.side) break;
        }
        if (!at) {
          if (isBox) lost++;
          if (c.weight < OVER) continue;
          [at, side] = [edge(c, w, h, taken), 0];
        }
      }
      o.side = side;
      taken.push(at);
      used.add(c.key);
      const [x, y] = c.kind === "year" ? [c.x + 4, c.y - h / 2] : [at[0] + 5, at[1] + 5];
      o.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      if (!o.on) o.el.classList.toggle("on", (o.on = true));
      if (!isBox) continue;
      stand++;
      leads += `M${c.x.toFixed(1)} ${c.y.toFixed(1)}L${clamp(c.x, x, x + w).toFixed(1)} ${clamp(c.y, y, y + h).toFixed(1)}`;
      ends += `M${(c.x - 4.5).toFixed(1)} ${c.y.toFixed(1)}a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0`;
    }
    for (const [key, o] of pool) if (o.on && !used.has(key)) o.el.classList.toggle("on", (o.on = false));
    lines.setAttribute("d", leads);
    points.setAttribute("d", ends);
    if ([...pool.values()].some((o) => o.fresh)) labels.renew();
  }

  /* While only the light moves, the words stand where they are. */
  const from = new Float32Array(16);
  let shown = NaN;
  const labels = {
    /** Something else is picked, or shown. */
    renew(): void {
      stale = true;
      scene.wake();
    },
    follow(): void {
      if (!stale && shown === clock.T && from.every((v, i) => v === eye.vp[i])) return;
      from.set(eye.vp);
      shown = clock.T;
      stale = false;
      lay();
    },
  };
  const sizes = new ResizeObserver(measure);
  for (const part of [stage, free, head, rail, time, keys, ...panels]) sizes.observe(part); // `free` changes with the site's bar for no data
  document.fonts.addEventListener("loadingdone", () => {
    for (const o of pool.values()) o.fresh = true;
    labels.renew();
  }, { signal });
  signal.addEventListener("abort", () => sizes.disconnect());
  return labels;
}
export type Labels = ReturnType<typeof openLabels>;
