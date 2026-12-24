/**
 * moneromempool/Funnel.tsx — the ring funnel: what anybody can see of a transaction
 * (MM-4, XMRIRISH-20261222-36). `insp.ts` decides the strands and where their dots are.
 *
 * Every member of a ring is drawn alike, and so is every dot on one: which of them is
 * spent is not public, and nothing here hints at one. The canvas holds no text.
 *
 * Its dots run on the site's one shared clock, and only while the funnel is in view.
 * Under reduced motion they stand, and no frame is asked for.
 */

import * as React from "react";
import { useAnimationSeconds } from "@/design/useAnimationClock";
import { observeDrawable } from "@/design/usePageActive";
import { readReducedMotion, useReducedMotion } from "@/design/useReducedMotion";
import { fI } from "./model";
import { FUNNEL, dotsOf, fExact, funnelOf, type FunnelArt } from "./insp";
import { plural } from "./track";

/** `t`: seconds, or null for dots that stand. */
function paint(cv: HTMLCanvasElement, art: FunnelArt, t: number | null) {
  const w = cv.clientWidth;
  const c = cv.getContext("2d");
  if (!c || w < 10) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const [pw, ph] = [Math.round(w * dpr), Math.round(FUNNEL.h * dpr)];
  if (cv.width !== pw || cv.height !== ph) [cv.width, cv.height] = [pw, ph];
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, FUNNEL.h);
  const cs = getComputedStyle(cv);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  const ink = (a: number) => `rgba(${v("--ink")},${a})`;
  const org = (a: number) => `rgba(${v("--drgb")},${a})`;
  // it is as wide as the panel, and always as high
  const k = w / FUNNEL.w;

  for (const { kind, p } of art.strands) {
    c.beginPath();
    c.moveTo(p[0] * k, p[1]);
    c.bezierCurveTo(p[2] * k, p[3], p[4] * k, p[5], p[6] * k, p[7]);
    c.lineWidth = kind === "image" || kind === "out" ? 3.2 : 1;
    c.strokeStyle = kind === "member" ? ink(0.2) : kind === "fee" ? ink(0.45) : org(0.55);
    c.setLineDash(kind === "fee" ? [3, 3] : []);
    c.stroke();
  }
  c.setLineDash([]);
  c.fillStyle = ink(0.55);
  for (const y of art.rings) {
    c.beginPath();
    for (const [dx, dy] of [[-5.6, 0], [0, -5.6], [5.6, 0], [0, 5.6]]) c.lineTo(118 * k + dx, y + dy);
    c.fill();
  }
  c.fillStyle = v("--sf3");
  c.fillRect(176 * k, 68, 30 * k, 40);
  c.strokeStyle = org(0.8);
  c.lineWidth = 1;
  c.strokeRect(176 * k + 0.5, 68.5, 30 * k - 1, 39);

  art.strands.forEach((s, i) => {
    c.fillStyle = s.kind === "member" ? v("--trk") : s.kind === "fee" ? ink(0.8) : v("--ac");
    for (const [x, y] of dotsOf(s, i, t)) c.fillRect(x * k - 1.2, y - 1.2, 2.4, 2.4);
  });
  c.fillStyle = v("--trk");
  for (const y of art.outs) {
    c.beginPath();
    c.arc(286 * k, y, 3.5, 0, 7);
    c.fill();
  }
}

export interface FunnelProps {
  /** Each input's ring size. */
  rings: readonly number[];
  /** Each output's view tag, null where it is not read. */
  tags: readonly (string | null)[];
  /** Piconero. */
  fee: number | null;
  /** From before RingCT, when amounts were public. */
  old: boolean;
}

export function Funnel({ rings, tags, fee, old }: FunnelProps) {
  const cv = React.useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion() || readReducedMotion();
  const [seen, setSeen] = React.useState(false);
  const t = useAnimationSeconds({ fps: 30, enabled: seen && !reduced });
  const sig = `${rings.join()}/${tags.length}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- its signature says all of it
  const art = React.useMemo(() => funnelOf(rings, tags.length), [sig]);
  const [wide, setWide] = React.useState(0);
  React.useEffect(() => {
    const el = cv.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWide(el.clientWidth));
    ro.observe(el);
    const off = observeDrawable(el, setSeen);
    return () => {
      ro.disconnect();
      off();
    };
  }, []);
  React.useEffect(() => {
    if (cv.current) paint(cv.current, art, reduced ? null : t);
  }, [art, t, reduced, wide]);

  const drawn = (n: number) => (n > FUNNEL.most ? ` · ${FUNNEL.most} drawn` : "");
  const same = new Set(rings).size === 1 ? fI(rings[0]) : null;
  const strands = (kind: string) => art.strands.filter((s) => s.kind === kind).length;
  return (
    <div className="mm-fun" data-mm-funnel={`${strands("member")}/${strands("image")}/${strands("out")}`}>
      <canvas
        ref={cv}
        role="img"
        aria-label={`Ring funnel: ${plural(rings.length, "input")}, each a ring${same ? ` of ${same} members` : ""} drawn alike; their key images and ${plural(tags.length, "one-time output")} leave; ${old ? "the amounts are public and not read here" : "the fee is the only public number"}`}
      />
      <span className="mm-fl" style={{ top: 3 }}>
        {plural(rings.length, "input")} × {same ?? "its ring's"} members{drawn(rings.length)}
      </span>
      {/* beside the first mark, and above the box of the transaction where a single one is level with it */}
      <span className="mm-fl mm-fl--k" style={{ top: Math.min(art.rings[0], 68) - 18 }}>
        key image{art.rings.length === 1 ? "" : "s"}
      </span>
      <span className="mm-fl mm-fl--t">tx</span>
      {art.outs.map((y, i) =>
        tags[i] ? (
          <span key={i} className="mm-fl mm-fl--r" style={{ top: y - 18 }}>
            tag {tags[i]}
          </span>
        ) : null,
      )}
      {tags.length > FUNNEL.most ? (
        <span className="mm-fl mm-fl--r" style={{ top: 116 }}>
          +{plural(tags.length - FUNNEL.most, "more output")}
        </span>
      ) : null}
      <span className="mm-fl mm-fl--r" style={{ top: 162 }}>
        fee {fee === null ? "—" : fExact(fee)} XMR · public
      </span>
    </div>
  );
}
