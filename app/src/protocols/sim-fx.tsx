// Ported from five01/src/protocols/sim-fx.jsx — shared FX primitives for the
// high-fidelity protocol simulation stages.
//
// ES exports (formerly window globals):
//   useMouseParallax(ref)  — mouse-relative parallax offset (-1..1 each axis)
//   <SvgDefs />            — reusable filter/gradient defs (glow, blur, parallax)
//   <GlowOrb cx cy r ...>  — high-fidelity SVG orb with layered radial gradients
//   <ParticleStream />     — canvas particle layer with depth, trails, glow
//   <Volumetric3D />       — wrapper that adds CSS perspective + drift parallax
//   <Spotlight />          — cursor-following soft light overlay
//
// Self-contained: no network, no Three.js, no localStorage.

import * as React from "react";
import { byTier, getDeviceTier } from "@/design/deviceTier";
import { observeDrawable } from "@/design/usePageActive";
import { useReducedMotion } from "@/design/useReducedMotion";

/* ── high-precision frame tick (60fps) ────────────────────── */
export function useFrame() {
  const [n, setN] = React.useState(0);
  const reduceMotion = useReducedMotion();
  React.useEffect(() => {
    // Freeze at whatever value `n` already holds — no reason to keep ticking
    // a counter that only exists to drive motion nobody wants to see.
    if (reduceMotion) return;
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      if (t - last >= 16) { setN((x) => x + 1); last = t; }
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (raf) return;
      last = performance.now(); // avoid a burst of catch-up ticks on resume
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => {
      if (document.hidden) stop(); else start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) start();
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduceMotion]);
  return n;
}


/* ── mouse parallax hook ──────────────────────────────────── */
export function useMouseParallax(ref: React.RefObject<HTMLElement | null>, strength = 1) {
  const [p, setP] = React.useState({ x: 0, y: 0 });
  const reduceMotion = useReducedMotion();
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (reduceMotion) {
      // No easing loop at all — the offset snaps straight to the pointer
      // position, one setState per pointer event, never per-frame.
      const onMove = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        setP({
          x: +(((e.clientX - r.left) / r.width - 0.5) * 2 * strength).toFixed(3),
          y: +(((e.clientY - r.top) / r.height - 0.5) * 2 * strength).toFixed(3),
        });
      };
      const onLeave = () => setP({ x: 0, y: 0 });
      el.addEventListener("mousemove", onMove);
      el.addEventListener("mouseleave", onLeave);
      return () => {
        el.removeEventListener("mousemove", onMove);
        el.removeEventListener("mouseleave", onLeave);
      };
    }

    let raf = 0;
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let lastTs: number | null = null;

    // Frame-rate-independent easing: the old `cur += (target - cur) * 0.08`
    // per rAF tick converged faster in wall-clock time on a 120/144Hz display
    // than on 60Hz (more ticks/sec = more 8% steps/sec). `1 - exp(-dt/TAU)`
    // reproduces the same settle feel at any refresh rate. TAU=0.2s is the
    // continuous-time constant equivalent to K=0.08 at 60fps — solving
    // K = 1 - exp(-(1/60)/TAU) for TAU.
    const TAU = 0.2;

    const animate = (now: number) => {
      const dt = lastTs === null ? 1 / 60 : Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      const ease = 1 - Math.exp(-dt / TAU);
      cur.x += (target.x - cur.x) * ease;
      cur.y += (target.y - cur.y) * ease;
      setP({ x: +cur.x.toFixed(3), y: +cur.y.toFixed(3) });
      if (Math.abs(cur.x - target.x) > 0.001 || Math.abs(cur.y - target.y) > 0.001) {
        raf = requestAnimationFrame(animate);
      } else {
        raf = 0;
      }
    };
    const kick = () => {
      if (!raf) { lastTs = null; raf = requestAnimationFrame(animate); }
    };
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width  - 0.5) * 2 * strength;
      target.y = ((e.clientY - r.top)  / r.height - 0.5) * 2 * strength;
      kick();
    };
    const onLeave = () => { target.x = 0; target.y = 0; kick(); };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => { el.removeEventListener("mousemove", onMove); el.removeEventListener("mouseleave", onLeave); if (raf) cancelAnimationFrame(raf); };
  }, [strength, reduceMotion]);
  return p;
}


/* ── PlateDef · a plate of the stage's own ground behind a text ─── */
/** What drifts or sweeps past behind a text then does not take its contrast. */
export const PlateDef = ({ id }: { id: string }) => (
  <filter id={id} x="-1%" y="-15%" width="102%" height="130%" colorInterpolationFilters="sRGB">
    <feFlood style={{ floodColor: "var(--surface-ground)" }} floodOpacity="0.94" result="plate" />
    <feMerge><feMergeNode in="plate" /><feMergeNode in="SourceGraphic" /></feMerge>
  </filter>
);

/* ── SvgDefs · reusable filters/gradients ─────────────────── */
export function SvgDefs({ id = "fx" }: any) {
  return (
    <defs>
      {/* deep glow — bloom layer */}
      <filter id={id + "-bloom"} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur1" />
        <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur2" />
        <feMerge>
          <feMergeNode in="blur2" />
          <feMergeNode in="blur1" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      {/* soft glow */}
      <filter id={id + "-glow"} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
      {/* heavy bloom (volumetric) */}
      <filter id={id + "-bloom-heavy"} x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="2"  result="b1" />
        <feGaussianBlur in="SourceGraphic" stdDeviation="8"  result="b2" />
        <feGaussianBlur in="SourceGraphic" stdDeviation="22" result="b3" />
        <feMerge>
          <feMergeNode in="b3" />
          <feMergeNode in="b2" />
          <feMergeNode in="b1" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      {/* depth-of-field — distant blur */}
      <filter id={id + "-dof-far"}><feGaussianBlur stdDeviation="1.4" /></filter>
      <PlateDef id={id + "-plate"} />

      {/* gradients */}
      <radialGradient id={id + "-flame-core"}>
        <stop offset="0%"   stopColor="#ffe2a8" stopOpacity="1" />
        <stop offset="30%"  stopColor="#ffb978" stopOpacity="0.95" />
        <stop offset="60%"  stopColor="var(--accent-data)" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#8a3e07" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id + "-ember"}>
        <stop offset="0%"   stopColor="#ffce8a" stopOpacity="1" />
        <stop offset="60%"  stopColor="var(--accent-data)" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#4a2104" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id + "-orb-purple"}>
        <stop offset="0%"   stopColor="#e6c8ff" stopOpacity="1" />
        <stop offset="40%"  stopColor="#b87aff" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#5f2db5" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id + "-orb-cyan"}>
        <stop offset="0%"   stopColor="#d9f4ff" stopOpacity="1" />
        <stop offset="40%"  stopColor="#5ed3f4" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#1a5b75" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id + "-spotlight"}>
        <stop offset="0%"   stopColor="rgba(255,255,255,0.08)" />
        <stop offset="100%" stopColor="rgba(255,255,255,0)" />
      </radialGradient>

      {/* anisotropic light shaft */}
      <linearGradient id={id + "-shaft"} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="rgba(255,200,140,0)" />
        <stop offset="40%"  stopColor="rgba(255,200,140,0.18)" />
        <stop offset="100%" stopColor="rgba(255,200,140,0)" />
      </linearGradient>
    </defs>
  );
}


/* ── GlowOrb · layered SVG orb with bloom ─────────────────── */
export function GlowOrb({ cx, cy, r = 6, color = "var(--tk-accent)", gradId, pulse = false }: any) {
  const id = "fx";
  return (
    <g style={{ transformOrigin: `${cx}px ${cy}px` }}>
      {/* outer halo */}
      <circle cx={cx} cy={cy} r={r * 4.5} fill={`url(#${id}-${gradId || "flame-core"})`} opacity={0.25}>
        {pulse ? <animate attributeName="opacity" values="0.15;0.4;0.15" dur="2.4s" repeatCount="indefinite" /> : null}
      </circle>
      {/* mid glow */}
      <circle cx={cx} cy={cy} r={r * 2.2} fill={`url(#${id}-${gradId || "flame-core"})`} opacity={0.55} />
      {/* hot core */}
      <circle cx={cx} cy={cy} r={r} fill={color}
        style={{ filter: `url(#${id}-bloom)` }}>
        {pulse ? <animate attributeName="r" values={`${r * 0.85};${r * 1.15};${r * 0.85}`} dur="1.6s" repeatCount="indefinite" /> : null}
      </circle>
    </g>
  );
}


/* ── ParticleStream · canvas-based particle field with depth ── */
export function ParticleStream({
  count = 80,
  width = 1080,
  height = 460,
  color = "rgba(255,178,90,0.85)",
  altColor = "rgba(184,122,255,0.85)",
  altRatio = 0.18,
  speedMul = 1,
  gravity = 0,            // negative = rising
  size = [0.8, 2.4],
  trail = true,
  depth = true,
  spread = "rect",        // rect | bottom-up | radial
  cx, cy, radius,         // for radial
  className,
  style,
}: any) {
  const ref = React.useRef<HTMLCanvasElement | null>(null);
  const tier = getDeviceTier();
  const reduceMotion = useReducedMotion();
  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // DPR is quadratic in fill cost; 1.5 on a phone is not tellable apart
    // from 2 at that pixel pitch.
    const dpr = Math.min(window.devicePixelRatio || 1, byTier(tier, { high: 2, mid: 2, low: 1.5 }));
    canvas.width = width * dpr; canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rng = () => Math.random();
    // v6.0.8: tier the particle budget. Each particle draws THREE stacked arcs
    // per frame (the depth-aware bloom below), so the per-frame cost is 3× the
    // count — this is the most fill-heavy loop in the simulators.
    const tierCount = Math.max(1, Math.round(count * byTier(tier, { high: 1, mid: 0.5, low: 0.25 })));
    // particles include z (depth, 0..1); 0 = far, 1 = near
    const ps = Array.from({ length: tierCount }).map(() => spawn());
    function spawn() {
      let x, y;
      if (spread === "radial" && radius != null) {
        const a = rng() * Math.PI * 2;
        const r = rng() * radius;
        x = (cx ?? width / 2) + Math.cos(a) * r;
        y = (cy ?? height / 2) + Math.sin(a) * r;
      } else if (spread === "bottom-up") {
        x = rng() * width;
        y = height + rng() * 40;
      } else {
        x = rng() * width;
        y = rng() * height;
      }
      const z = depth ? rng() : 0.5;
      return {
        x, y, z,
        vx: (rng() - 0.5) * 0.3 * speedMul,
        vy: (gravity || (spread === "bottom-up" ? -1 : 0)) * (0.4 + rng() * 0.5) * speedMul,
        r: size[0] + rng() * (size[1] - size[0]),
        a: 0.4 + rng() * 0.6,
        ph: rng() * Math.PI * 2,
        hue: rng() < altRatio ? "alt" : "main",
        life: 0,
        maxLife: 80 + rng() * 220,
      };
    }

    // `k` normalises this frame's elapsed time to 60fps-equivalent steps
    // (k=1 ⇔ 1/60s just passed), same treatment as design/ArtBackground's
    // particle field — keeps the drift speed identical across refresh rates.
    const draw = (k: number) => {
      // ghost trail with alpha-clear (poor man's trail accumulation)
      if (trail) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = "lighter";
      } else {
        ctx.clearRect(0, 0, width, height);
        ctx.globalCompositeOperation = "lighter";
      }

      for (const p of ps) {
        p.life += k;
        if (p.life > p.maxLife ||
            p.x < -20 || p.x > width + 20 || p.y < -40 || p.y > height + 40) {
          Object.assign(p, spawn(), { life: 0 });
          continue;
        }
        p.x += p.vx * k; p.y += p.vy * k;
        p.ph += 0.03 * k;

        const depthScale = depth ? 0.4 + p.z * 0.6 : 1;
        const r = p.r * depthScale;
        const lifeFade = 1 - Math.abs(p.life / p.maxLife - 0.5) * 2;
        const a = p.a * lifeFade * (0.7 + Math.sin(p.ph) * 0.3) * depthScale;

        const c = p.hue === "alt" ? altColor : color;
        // glow halo (depth-aware bloom)
        ctx.globalAlpha = a * 0.25;
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a * 0.55;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    // Reduced motion: one calm frame, no rAF loop — same rationale as
    // ArtBackground's particle field. `trail` mode alpha-clears instead of
    // clearing, which assumes prior frames; skip that and just clear once.
    if (reduceMotion) {
      ctx.clearRect(0, 0, width, height);
      draw(0);
      return;
    }

    let raf = 0;
    let lastTs: number | null = null;
    draw(0); // instant first paint, matching the old synchronous tick() call

    const tick = (now: number) => {
      const dt = lastTs === null ? 0 : Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      draw(dt / (1 / 60));
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf) return;
      lastTs = null; // avoid a huge dt spike on resume
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    // Draw only while the tab is in front AND this canvas is on screen.
    // `globalCompositeOperation = "lighter"` above is kept deliberately — it is
    // what makes the three stacked arcs read as additive bloom rather than
    // three flat discs, so it is load-bearing for the visual, not decoration.
    // It does force a read-modify-write per pixel though, which is exactly why
    // not running the loop when nobody can see it matters more here than
    // anywhere else in the app.
    const undrawable = observeDrawable(canvas, (drawable) => {
      if (drawable) start(); else stop();
    });

    return () => { undrawable(); stop(); };
  }, [tier, reduceMotion, count, width, height, color, altColor, altRatio, speedMul, gravity, size[0], size[1], trail, depth, spread, cx, cy, radius]);
  return <canvas ref={ref} width={width} height={height}
    className={className}
    style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "screen", ...style }} />;
}


/* ── Volumetric3D · 3D perspective wrapper with mouse drift ── */
export function Volumetric3D({ children, depth = 800, intensity = 1, style, className }: any) {
  const ref = React.useRef<HTMLDivElement>(null);
  const p = useMouseParallax(ref, intensity * 0.4);
  return (
    <div ref={ref} className={"vol3d " + (className || "")}
      style={{
        position: "relative",
        perspective: depth + "px",
        perspectiveOrigin: `${50 + p.x * 8}% ${50 + p.y * 6}%`,
        transformStyle: "preserve-3d",
        ...style,
      }}>
      <div style={{
        transform: `rotateX(${(-p.y * 4).toFixed(2)}deg) rotateY(${(p.x * 6).toFixed(2)}deg)`,
        transformStyle: "preserve-3d",
        // D0651/D0652: 0.5s exact → var(--d-4). cubic-bezier(0.2, 0.7, 0.3, 1)
        // reconciled to var(--e-decel) — same reasoning as styles.css:.panel,
        // which shares this exact curve: sampled at y=0.2/0.5/0.9 it tracks
        // Material's decelerate curve (0,0,.2,1) to within ~0.03-0.08 in x.
        transition: "transform var(--d-4) var(--e-decel)",
        width: "100%", height: "100%",
      }}>
        {children}
      </div>
    </div>
  );
}


/* ── Spotlight · cursor-following soft light ──────────────── */
export function Spotlight({ children, color = "rgba(255,122,26,0.08)", radius = 320, className }: any) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--sx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      el.style.setProperty("--sy", ((e.clientY - r.top)  / r.height * 100).toFixed(1) + "%");
    };
    const onLeave = () => { el.style.setProperty("--sx", "50%"); el.style.setProperty("--sy", "50%"); };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => { el.removeEventListener("mousemove", onMove); el.removeEventListener("mouseleave", onLeave); };
  }, []);
  return (
    <div ref={ref} className={"spotlight " + (className || "")}
      style={{ position: "relative", "--sx": "50%", "--sy": "50%" } as React.CSSProperties}>
      {children}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: `radial-gradient(circle ${radius}px at var(--sx) var(--sy), ${color}, transparent 65%)`,
        mixBlendMode: "screen",
      }} />
    </div>
  );
}
