/**
 * landing/boot/Stage.tsx — puts the boot over Home on its first visit in a session, and the orb and the pictures in the doors on every visit.
 * What draws them is engine.ts, a script of its own that comes after the page. While the boot runs the page lies under it, whole and there
 * for a reader of the screen, and any key, click or tap ends it. Without WebGL 2, or for a reader who saves data, nothing of it is loaded.
 */
import * as React from "react";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";
import { readReducedMotion, useReducedMotion } from "@/design/useReducedMotion";
import { Arrow, useIsoLayoutEffect } from "../bits";
import type { Canvases } from "../Doors";
import type { Engine, Live } from "./engine";
import { BOOT_KEY, bootWillRun, CANVAS_GLOBAL, COLDBOOT_FLAG, CONTEXT, ENDS_GLOBAL, PATIENCE_MS, PENDING_CLASS, RUNNING_CLASS, T0_GLOBAL } from "./gate";
import { setStage } from "./state";

interface Seams {
  [COLDBOOT_FLAG]?: string;
  [T0_GLOBAL]?: number;
  [CANVAS_GLOBAL]?: HTMLCanvasElement;
  [ENDS_GLOBAL]?: (tell: (() => void) | null) => void;
}
const onClient = typeof window !== "undefined";
const seams = (onClient ? window : {}) as unknown as Seams;
const root = onClient ? document.documentElement : null;

const load = () => import("./engine");
// This module runs before the page is hydrated. Where a boot is coming, its script is asked for right here.
if (root?.classList.contains(PENDING_CLASS)) load().catch(() => {});

const savesData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
/** The canvas with the context that index.html has found, or a new one. It is kept at hand until something is drawn on it. */
function findCanvas(): HTMLCanvasElement | null {
  const canvas = seams[CANVAS_GLOBAL] ?? document.createElement("canvas");
  if (!canvas.getContext("webgl2", CONTEXT)) return null;
  return (seams[CANVAS_GLOBAL] = canvas);
}
/** Gives the context back if nothing has been drawn on it. */
function dropCanvas(): void {
  seams[CANVAS_GLOBAL]?.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  seams[CANVAS_GLOBAL] = undefined;
}
function wasHere(): boolean {
  try {
    const been = sessionStorage.getItem(BOOT_KEY) !== null;
    sessionStorage.setItem(BOOT_KEY, "1");
    return been;
  } catch {
    return true; // a browser that keeps nothing cannot say that this is the first visit
  }
}

/** All that shows on Home but the boot's own strip. Each part is faded by itself, because the strip lies inside of them. */
function underBoot(strip: HTMLElement): HTMLElement[] {
  const all: Element[] = [];
  for (let inner: Element = strip; inner.parentElement && !inner.classList.contains("art-stage"); inner = inner.parentElement)
    all.push(...[...inner.parentElement.children].filter((el) => el !== inner));
  return all as HTMLElement[];
}

function whenIdle(go: () => void): void {
  if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 2000 });
  else setTimeout(go, 200);
}

export interface StageProps {
  readonly slot: React.RefObject<HTMLDivElement>;
  readonly doors: React.MutableRefObject<Canvases>;
  readonly glow: React.RefObject<HTMLElement>;
  readonly live: Live;
}

/** What there is to do while a boot is wanted. */
interface Boot {
  /** Ends it: by itself, or by the reader, at once. */
  readonly over: (byItself: boolean) => void;
  /** It has begun, and the reader waits no longer. */
  readonly began: () => void;
}

export const Stage = React.memo(function Stage({ slot, doors, glow, live }: StageProps) {
  const strip = React.useRef<HTMLDivElement>(null);
  const bar = React.useRef<HTMLElement>(null);
  const boot = React.useRef<Boot | null>(null);
  const engine = React.useRef<Engine | null>(null);
  const newest = React.useRef(live);
  newest.current = live;
  const still = useReducedMotion();

  const unlit = () => {
    const name = glow.current;
    if (!name) return;
    name.removeAttribute("data-lit");
    name.style.opacity = "";
  };
  /** Whether the page opens with the boot. Decided once, and no longer true when the boot has begun or was ended. */
  const wanted = React.useRef<boolean>();

  // Before anything of the page is painted. On a page that was loaded here index.html has decided it, on the way from another page it is
  // decided now.
  useIsoLayoutEffect(() => {
    const el = strip.current;
    const tellEnd = seams[ENDS_GLOBAL];
    if (!el || !root || !tellEnd) return;
    const from = seams[T0_GLOBAL] ?? performance.now();
    wanted.current ??=
      seams[T0_GLOBAL] === undefined
        ? bootWillRun(seams[COLDBOOT_FLAG], location.pathname + location.hash, wasHere(), readReducedMotion(), savesData(), () => findCanvas() !== null)
        : root.classList.contains(PENDING_CLASS) && performance.now() - from < PATIENCE_MS;
    root.classList.remove(PENDING_CLASS);
    el.dataset.coldbootDecided = wanted.current ? "boot" : "rest";
    if (!wanted.current) return tellEnd(null);

    // The reader waits so long for the boot to begin, and no longer. Time in which nobody looks does not count.
    let patience = 0;
    const waits = (since: number) => {
      clearTimeout(patience);
      if (isPageActive()) patience = window.setTimeout(() => over(false), since + PATIENCE_MS - performance.now());
    };
    waits(from);
    const offActive = onPageActiveChange(() => waits(performance.now()));
    const began = () => {
      wanted.current = false;
      seams[T0_GLOBAL] = undefined;
      offActive();
      clearTimeout(patience);
    };
    const clear = () => {
      boot.current = null;
      tellEnd(null);
      offActive();
      clearTimeout(patience);
      root.classList.remove(RUNNING_CLASS);
      delete el.dataset.coldboot;
      for (const part of [...underBoot(el), el]) part.style.opacity = "";
      setStage({ boots: false, made: true });
    };
    const over = (byItself: boolean) => {
      if (!boot.current) return;
      began();
      if (byItself) glow.current?.setAttribute("data-lit", "");
      else unlit();
      clear();
      if (!byItself) engine.current?.land();
    };
    boot.current = { over, began };
    tellEnd(() => over(false));
    root.classList.add(RUNNING_CLASS);
    el.dataset.coldboot = "";
    setStage({ boots: true });
    return () => {
      if (boot.current) clear();
    };
  }, [glow]);

  // What draws. It is asked for when the page stands, and it goes, with its context, when the page does.
  useIsoLayoutEffect(() => {
    const el = strip.current;
    const page = el?.parentElement;
    const frame = page?.closest<HTMLElement>(".art");
    const hero = page?.querySelector<HTMLElement>(".h-hero");
    const place = slot.current;
    const without = () => {
      boot.current?.over(false);
      setStage({ none: true });
    };
    if (!el || !page || !frame || !hero || !place || savesData() || !CSS.supports("selector(:has(a))")) return without();
    let left = false;
    let canvas: HTMLCanvasElement | null = null;
    const close = () => {
      left = true;
      engine.current?.close();
      engine.current = null;
      canvas?.remove();
      dropCanvas();
      delete page.dataset.stage;
      setStage({ made: true, drawn: false, none: false });
    };
    const lost = (why: unknown) => {
      if (left) return;
      console.warn("Home stands without its stage:", why);
      close();
      without();
    };
    const open = ({ drawHome }: typeof import("./engine")) => {
      if (left || !canvas) return;
      canvas.className = "h-stage";
      canvas.setAttribute("aria-hidden", "true");
      canvas.dataset.hidden = "";
      const show = () => delete canvas?.dataset.hidden;
      frame.append(canvas);
      engine.current = drawHome(
        { canvas, hero, slot: place, doors: doors.current, under: underBoot(el), strip: el, bar: bar.current as HTMLElement, glow: glow.current as HTMLElement },
        newest.current,
        { boots: boot.current !== null, still: readReducedMotion() },
        {
          makes: (on) => setStage({ made: !on }),
          begins: () => {
            boot.current?.began();
            return boot.current !== null && show();
          },
          landed: () => boot.current?.over(true),
          cooled: unlit,
          stands: () => {
            show();
            page.dataset.stage = "";
            setStage({ drawn: true });
          },
          lost,
        },
      );
      seams[CANVAS_GLOBAL] = undefined;
    };
    const ask = () => {
      if (left) return;
      canvas = findCanvas();
      if (canvas) load().then(open).catch(lost);
      else without();
    };
    if (boot.current) ask();
    else whenIdle(ask);
    return close;
  }, [slot, doors, glow]);

  React.useEffect(() => engine.current?.set(live), [live]);
  React.useEffect(() => {
    if (still) boot.current?.over(false);
    engine.current?.still(still);
  }, [still]);

  return (
    <div className="h-boot" ref={strip} aria-hidden="true" hidden>
      <div className="h-bar">
        <i ref={bar} />
      </div>
      <button type="button" className="h-skip" tabIndex={-1} aria-label="Skip the boot sequence">
        <Arrow />
      </button>
    </div>
  );
});
