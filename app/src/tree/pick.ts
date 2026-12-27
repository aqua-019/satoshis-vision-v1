/* What grows on the tree and can be picked: where it stands on a day, and which is nearest to a point of the stage. */

import type { Eye, Point } from "./camera.ts";
import type { Facts } from "./facts.ts";
import { PICKS, type Pick, type Shape } from "./geometry.ts";
import type { Places } from "./where.ts";

/** One thing on the tree: a letter of PICKS, or `l` for a limb, and its number. `ev` is the event of a twig, and `s` how far
    along a limb it was picked. */
export interface Thing { ty: Pick | "l"; id: number; ev?: number; s?: number; at?: Point; from: number; till: number }

/** How far a thing reaches: the larger, the nearer the pointer has to come. */
const REACH: Record<Thing["ty"], number> = { n: 1.3, c: 0.5, d: 0.55, m: 0.55, v: 0.5, t: 0.6, b: 1, r: 1, g: 1.5, l: 2.6, k: 1.6, w: 1.5, u: 1.5, y: 1.7 };
/** So many px of the stage a unit of the tree has to be before a thing can be picked, for those that are small. */
const FROM: Partial<Record<Thing["ty"], number>> = { k: 2.2, n: 3, c: 5, m: 5, v: 5 };
/** An older merge goes into the wood, and after so many days its twig is not to be told from it. */
const FADED = 2600;

export const same = (a: Thing | null, b: Thing | null): boolean => !!a && !!b && a.ty === b.ty && a.id === b.id && a.ev === b.ev;

export function openThings(F: Facts, S: Shape, where: Places, eye: Eye) {
  const { ty, ref, ev, p, t, te } = S.picks, kinds = [...PICKS] as Pick[];
  const first = new Map<string, number>();
  ty.forEach((k, i) => { if (!first.has(kinds[k] + ref[i])) first.set(kinds[k] + ref[i], i); });
  const nth = (i: number): Thing => ({ ty: kinds[ty[i]], id: ref[i], ...("cmv".includes(kinds[ty[i]]) && { ev: ev[i] }), at: { x: p[i * 3], y: p[i * 3 + 1], z: p[i * 3 + 2] }, from: t[i], till: te[i] });

  const things = {
    /** A thing by its kind and number. Its box points at the thing's own place. */
    of(kind: Thing["ty"], id: number): Thing {
      if (kind === "l") return { ty: "l", id, from: F.limbs[id].born, till: 1e9 };
      const x = nth(first.get(kind + id)!), spot = kind in S.spots ? S.spots[kind as keyof Shape["spots"]] : null;
      return spot ? { ...x, at: { x: spot[id * 3], y: spot[id * 3 + 1], z: spot[id * 3 + 2] } } : x;
    },
    /** What a code of the words names (./words.ts), and the day to show it on: the one it has just come on, or the last recorded one, if
        that is earlier. A limb is shown as it is on the day shown, unless it is new by then, and a root has no day. */
    named(code: string, T: number): [thing: Thing, day: number] {
      // The name of a limb can have a colon of its own.
      const [, kind, rest] = /^(.):(.*)$/.exec(code)!, [id, day] = rest.split(":"), x = things.of(({ i: "b", a: "n" }[kind] ?? kind) as Thing["ty"], kind === "l" ? F.limbs.findIndex((L) => L.id === rest) : +id);
      const come = (): number => {
        switch (x.ty) {
          case "b": return Math.max(+day + 0.48, F.items[x.id].tO + 0.6);
          case "n": return x.from + 0.5;
          case "t": case "u": return x.from + 1;
          default: return Math.floor(x.from) + 0.99;
        }
      };
      if (x.ty === "g" || x.ty === "r" || (x.ty === "l" && T >= x.from + 30)) return [x, T];
      return [x, x.ty === "l" ? F.now : Math.min(F.now, come())];
    },
    /** Where it stands on a day. Null before it is there, and once it is gone. */
    at(x: Thing, T: number): Point | null {
      if (T < x.from || T >= x.till) return null;
      if (x.ty === "b") return where.twig(x.id, T);
      if (x.ty === "l") return where.along(x.id, Math.min(x.s ?? Infinity, where.length(x.id, T)));
      return x.at!;
    },
    /** The nearest thing to a point of the stage, if one is near enough. */
    near(sx: number, sy: number, T: number, touch: boolean, talk: boolean): Thing | null {
      const px = eye.px;
      let best: Thing | null = null, most = (touch ? 24 : 15) ** 2;
      const nearer = (q: Point, kind: Thing["ty"]): boolean => {
        const s = eye.see(q.x, q.y, q.z), far = s ? ((s[0] - sx) ** 2 + (s[1] - sy) ** 2) * REACH[kind] : Infinity;
        if (far >= most) return false;
        most = far;
        return true;
      };
      const q = { x: 0, y: 0, z: 0 };
      for (let i = 0; i < ty.length; i++) {
        if (t[i] > T || T >= te[i]) continue;
        const kind = kinds[ty[i]];
        if (px < (FROM[kind] ?? 0) || (kind === "k" && !talk) || (kind === "n" && T > t[i] + FADED)) continue;
        if (kind === "b") {
          const at = !F.items[ref[i]].named && px < 1.6 ? null : where.twig(ref[i], T);
          if (at && nearer(at, kind)) best = nth(i);
          continue;
        }
        [q.x, q.y, q.z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
        if (nearer(q, kind)) best = nth(i);
      }
      F.limbs.forEach((L, id) => {
        if (L.born > T) return;
        const end = where.length(id, T);
        for (let s = 0; s <= end; s += Math.max(6, end / 40)) if (nearer(where.along(id, s), "l")) best = { ty: "l", id, s, from: L.born, till: 1e9 };
      });
      return best;
    },
    /** What stands on the tree on a day, for those who go from one thing to the next with the keyboard: limbs, twigs from the
        newest on, roots with their rootlets, and the days of chat from the last one on. */
    all(kind: "l" | "b" | "g" | "k", T: number): Thing[] {
      if (kind === "l") return F.limbs.flatMap((L, id) => (L.born <= T ? [things.of("l", id)] : []));
      if (kind === "g") return F.groups.flatMap((g) => [things.of("g", g.id), ...g.kids.map((id) => things.of("r", id))]);
      const found: Thing[] = [];
      for (let i = 0; i < ty.length; i++) if ((kinds[ty[i]] === kind || (kind === "b" && kinds[ty[i]] === "n")) && t[i] <= T && T < te[i]) found.push(nth(i));
      const when = (x: Thing): number => { const end = x.ty === "b" ? F.items[x.id].tE : null; return end !== null && end <= T ? end : x.from; };
      return found.sort((a, b) => when(b) - when(a));
    },
  };
  return things;
}
export type Things = ReturnType<typeof openThings>;
