/**
 * What the six protocol pages share over the picture: names and colours, the state, the row of buttons, and where a page
 * begins when a reader comes from another of the six. What they share below it is in below.tsx.
 */
import "./kit.css";
import * as React from "react";
import { useNavigationType } from "react-router-dom";
import { useReducedMotion } from "@/design/useReducedMotion";
import { quiet } from "@/stage/host";
import type { Pose } from "@/stage/stills";
import { R } from "../../../scripts/routes.mjs";
import { dayAndTime, type Id, type Protocol } from "./lib/today";

export const NAME: Record<Id, string> = { fcmp: "FCMP++", seraphis: "Seraphis", jamtis: "Jamtis", carrot: "Carrot", cuprate: "Cuprate" };
export const HUE: Record<Id, string> = { fcmp: "#B99BFF", seraphis: "#FF9A5A", jamtis: "#7CF0B4", carrot: "#6FD8FF", cuprate: "#F0B27A" };
export const IDS = Object.keys(NAME) as Id[];
export const pageOf = (id: Id): string => `${R.FUTURE_PROTOCOL}?p=${id}`;
export const simOf = (id: Id): string => `${R.LEARN_SIM}?p=${id}`;
export const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

/** What stands over the picture of a page: the title, the sentence under it, the cards that hang in the picture, and what the picture is. */
export interface Words { readonly title: React.ReactNode; readonly lede: React.ReactNode; readonly pins: readonly (readonly [at: string, card: React.ReactNode])[]; readonly says?: React.ReactNode }

/** The row at the foot of the stage: what can be done here, and what the picture is. */
export function Dock({ children, says }: { children?: React.ReactNode; says?: React.ReactNode }) {
  return <div className="dock">{children}<span className="chip model">Model</span>{says ? <span className="m low">{says}</span> : null}</div>;
}
/** Buttons of which one is pressed. */
export function Seg({ label, of, at, pick }: { label: string; of: readonly string[]; at: number; pick: (i: number) => void }) {
  return <div className="seg" role="group" aria-label={label}>{of.map((name, i) => <button key={name} type="button" aria-pressed={i === at} onClick={() => pick(i)}>{name}</button>)}</div>;
}
/** What a button changed, for a reader who hears the page. Empty until something changes. */
export const Said = ({ children }: { children?: React.ReactNode }) => <p className="sr-only" role="status">{children}</p>;

export const Checked = ({ at }: { at: string }) => <span className="chip on">Checked <time dateTime={at}>{dayAndTime(at)}</time></span>;

/** What a picture is that has the figures of the day in it. */
export const daily = (what: string, at: string) => <>{what} The figures are from the daily check of <time dateTime={at}>{dayAndTime(at)}</time>.</>;

/** A browser may know WebGL2 and refuse it all the same. So it is asked for it, once, and only where a page has to know. */
let gives: boolean | undefined;
function webgl2(): boolean {
  if (gives === undefined) {
    const gl = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("webgl2");
    gives = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return gives;
}

/**
 * Whether the pictures stand still here: the reader wants no motion or little data, or the browser does not draw them, which
 * it is only asked if `ask`. Null before the page stands, so that the static page and its first view agree.
 */
function useStill(ask: boolean): boolean | null {
  const [here, setHere] = React.useState(false);
  useReducedMotion();
  React.useEffect(() => setHere(true), []);
  return quiet() || (here ? ask && !webgl2() : null);
}
/** The words of a page can say so. */
export const useStands = (): boolean => !!useStill(true);
/** Whether the engine draws `what` here, which is null where the still shows it already. */
export const useDraws = (what: string | null): boolean => useStill(what !== null) === false && what !== null;

/** Where a place of the scene stands in a still: from its middle, in widths and heights of the picture. */
export function spotOf({ M, places }: Partial<Pose> = {}, id: string): readonly [x: number, y: number] | null {
  const p = places?.[id];
  if (!M || !p) return null;
  const [x, y, , w] = [0, 1, 2, 3].map((i) => M[i] * p[0] + M[i + 4] * p[1] + M[i + 8] * p[2] + M[i + 12]);
  return [x / w / 2, -y / w / 2];
}

/** The state of a protocol, and when it is due. */
export function States({ of: p, when }: { of?: Protocol; when?: boolean }) {
  if (!p) return null;
  return <div className="states"><span className="chip on"><i className="dot" />{p.state}</span>{when && p.when ? <span className="chip">{p.when}</span> : null}</div>;
}

/**
 * The sections below the picture. On the five pages that no static file holds they are a chunk of their own, asked for at
 * once, so that the picture and the words over it do not wait for them. scripts/take-stills.mjs looks for the pictures in
 * them as soon as the title stands, so there the whole page waits, unless its static file has them already.
 */
export function Below({ children }: { children: React.ReactNode }) {
  const whole = typeof window !== "undefined" && window.__still && window.location.search;
  return <div className="wrap">{whole ? children : <React.Suspense fallback={<p className="low coming">loading…</p>}>{children}</React.Suspense>}</div>;
}

/**
 * A step from one of the six to another changes only the end of the address, and the site keeps scroll and focus where they
 * are then (routes/useRouteChrome.ts). These are pages of their own, so a new one begins at its top. The way back is the
 * site's, but it only knows of a page what it heard when something scrolled there, and a page that nobody had scrolled would
 * come back at the place of the one before it. So it hears where the page stands soon after it came, once the site listens
 * again, and when a reader is about to leave. A step through the history itself cannot tell: the page is gone by then.
 */
function useArrival() {
  const how = useNavigationType();
  React.useEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;
    if (how === "PUSH" && !window.location.hash) {
      for (const el of [document.scrollingElement, main]) if (el?.scrollTop) el.scrollTop = 0;
      if (document.activeElement !== main) main.focus({ preventScroll: true });
    }
    const tell = () => void main.dispatchEvent(new Event("scroll")), leaves = ["click", "keydown"], soon = setTimeout(tell, 100);
    leaves.forEach((e) => window.addEventListener(e, tell, true));
    return () => { clearTimeout(soon); leaves.forEach((e) => window.removeEventListener(e, tell, true)); };
  }, []);
}

/** Round every page of the six. Its class is what kit.css begins with. */
export function Kit(rest: React.HTMLAttributes<HTMLDivElement>) {
  useArrival();
  return <div {...rest} className="p-protocols-kit" />;
}
