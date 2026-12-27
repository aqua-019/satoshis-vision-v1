/**
 * landing/RiverStrip.tsx — the river under "Learn": a light for every event since Monero's first block, the names of the largest, today, and what comes
 * next. All of it is in the static page and stands in its place by CSS. The water is a picture beneath it (boot/river.ts), and until that
 * comes, or without a script, a quiet band of light. This file comes once the reader is near: see Learn.tsx.
 */
import * as React from "react";
import { Link } from "react-router-dom";
import { useHydrated } from "@/design/useHydrated";
import { useStage } from "./boot/state";
import { day } from "./dates";
import type { DoorFacts } from "./door-facts";
import * as page from "./names";
import { bandOf, besideOf, columnOf, dayOf, formOf, lightsOf, NAMES, NAMES_AT, yearOf } from "./river";
import { events, hues } from "./river-built";
import { paint } from "./still";

const px = (n: number) => `${Math.round(n * 10) / 10}px`;
const stop = (name: string) => `${page.timeline.to}?e=${name}`;
/** The hue of what is not here yet, and is not certain. */
const LEAN = "#8CFFB8";
/** How large a light is, with a name and without one. */
const [BIG, SMALL] = [42, 24];

/** Where everything stands, on the river that lies and on the one that runs down the page. */
function placesOf(today: number) {
  const [lying, upright] = [false, true].map((down) => formOf(today, down));
  const [across, over] = [lying, upright].map((form) => lightsOf(events, form));
  const [far, near] = [false, true].map((narrow) => columnOf(events, upright, narrow));
  const lights = events.map(([at, kind, hangs, title], i) => {
    const year = yearOf(hangs || at), share = lying.share(year), y = across[i], x = over[i], down = upright.from + upright.length * share;
    const [wide, laptop] = [false, true].map((l) => besideOf(at, y, l));
    const [words, small, up] = NAMES[at] ?? [title, day(at.length < 5 ? undefined : at) || at, 1];
    const [first, rest] = small.split(" · ");
    const style: Record<string, string | number> = { "--s": share.toFixed(5), "--y": px(y), "--x": px(x), "--r": px((title ? SMALL : BIG) * (0.62 + 0.75 * lying.size(year))), color: hues[kind] };
    if (wide) style["--w"] = px(wide.top);
    if (laptop) style["--l"] = px(laptop.top);
    if (far.has(at)) [style["--f"], style["--n"]] = [far, near].map((c) => px((c.get(at) as number) - 13 - down));
    const classes = [up ? "h-up" : "h-dn", !wide && "h-w0", wide?.left && "h-wl", !laptop && "h-l0", laptop?.left && "h-ll", !far.has(at) && "h-u0", title && "h-dim"];
    /** The stem of a name on the upright river, from the light to where the names begin. */
    const stem = (column: Map<string, number>) => (far.has(at) ? `M${px(x + 6)} ${px(down)}L${NAMES_AT - 22} ${px(column.get(at) as number)}H${NAMES_AT - 8}`.replaceAll("px", "") : "");
    return { at, words, first, rest, style, className: classes.filter(Boolean).join(" "), hue: hues[kind], stems: [stem(far), stem(near)] };
  });
  const { T, way, half } = lying, top = way.bitcoin(T) - half.bitcoin(T) - 16;
  return {
    lights,
    bands: [lying, upright].map((form) => (["bitcoin", "monero"] as const).map((which) => bandOf(form, which))),
    years: Array.from({ length: Math.floor(T) - 2013 }, (_, i) => ({ year: 2014 + i, at: lying.share(2014 + i).toFixed(5) })),
    now: { "--y": px(top), "--h": px(way.monero(T) + half.monero(T) + 14 - top) },
    next: px(way.monero(T + 0.714) - 34),
    then: px(way.monero(T + 0.714) + 40),
  };
}

/** The water as a still picture, where there will be no stage. It is large, so its grains come only then. */
function useStill(water: React.RefObject<HTMLCanvasElement | null>): void {
  const { none } = useStage();
  React.useEffect(() => {
    const el = water.current;
    if (!none || !el) return;
    let wait = 0;
    const draw = async () => {
      const { stillRiver } = await import("./boot/river");
      paint(el, stillRiver());
      el.dataset.drawn = "";
    };
    const watch = new ResizeObserver(() => {
      clearTimeout(wait);
      wait = window.setTimeout(() => void draw().catch(() => {}), 100);
    });
    watch.observe(el);
    return () => (watch.disconnect(), clearTimeout(wait));
  }, [water, none]);
}

export default React.memo(function River({ door, water }: { door: DoorFacts; water: React.RefObject<HTMLCanvasElement | null> }) {
  useStill(water);
  // the static page draws the river up to the day of the last check of the facts, and the page then to today
  const today = dayOf(useHydrated() ? Date.now() : Date.parse(door.checkedAt));
  const { lights, bands, years, now, next, then } = React.useMemo(() => placesOf(today), [today]);

  // the light that somebody points at, and what is told of each, which comes with the first pointing
  const [at, setAt] = React.useState(-1);
  const [told, setTold] = React.useState<typeof import("./river-told").default>();
  const point = (to: EventTarget | null) => {
    const el = to instanceof Element ? to : null;
    if (el?.closest(".h-told")) return;
    const i = Number(el?.closest<HTMLElement>("[data-light]")?.dataset.light ?? -1);
    setAt(i);
    if (i >= 0 && !told) import("./river-told").then((m) => setTold(m.default), () => {});
  };
  React.useEffect(() => {
    if (at < 0) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setAt(-1);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [at < 0]);
  const one = at >= 0 && told ? { ...lights[at], title: told[at][0], text: told[at][1] } : null;
  const { jamtis } = door;

  return (
    <>
      <div aria-hidden="true">
        <div className="h-band">
          {bands.map(([bitcoin, monero], down) => (
            <svg key={down} className={down ? "h-upright" : "h-lying"} viewBox={down ? "0 0 560 792" : "0 0 1032 596"} preserveAspectRatio="none">
              <path d={bitcoin} fill="#9a4a14" />
              <path d={monero} fill="#4a31b0" />
            </svg>
          ))}
        </div>
        <span className="h-side">What it gained</span>
        <span className="h-side h-low">What it withstood</span>
        <svg className="h-stems" viewBox="0 0 560 1042">
          {[0, 1].map((narrow) => (
            <g key={narrow} className={narrow ? "h-tight" : "h-roomy"}>
              {lights.map(({ at: key, hue, stems }) => stems[narrow] && <path key={key} d={stems[narrow]} stroke={hue} />)}
            </g>
          ))}
        </svg>
        <div className="h-years">
          {years.map(({ year, at: share }) => (
            <span key={year} style={{ "--s": share } as React.CSSProperties}>
              {(year % 2 === 0 || year > 2020) && year}
            </span>
          ))}
        </div>
        <span className="h-now" style={now as React.CSSProperties}>
          <em>today</em>
        </span>
      </div>
      <div
        onPointerOver={(e) => e.pointerType !== "touch" && point(e.target)}
        onPointerLeave={() => setAt(-1)}
        onFocus={(e) => e.target.matches(":focus-visible") && point(e.target)}
        onBlur={() => setAt(-1)}
      >
        <ol aria-label="Monero's story, from its first block to what comes next">
          {lights.map(({ at: key, words, first, rest, style, className }, i) => (
            <li key={key} className={className} style={style as React.CSSProperties} data-light={i}>
              <Link to={stop(key)} aria-describedby={i === at && one ? "h-told" : undefined}>
                <i />
                <span className="h-word">
                  <b>{words}</b>
                  <span>
                    {first}
                    {rest && <span className="h-more"> · {rest}</span>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
          <li className="h-ahead" style={{ "--y": next, color: hues.monero } as React.CSSProperties}>
            <Link to={stop("next")}>
              <i />
              <span className="h-word">
                <b>FCMP++</b>
                <span>Next · {door.fork}</span>
              </span>
            </Link>
          </li>
          {jamtis ? (
            <li className={jamtis === 2 ? "h-ahead h-after h-sure" : "h-ahead h-after"} style={{ "--y": then, color: LEAN } as React.CSSProperties}>
              <Link to={stop("jamtis")}>
                <i />
                <span className="h-word">
                  <b>Jamtis</b>
                  <span>{jamtis === 2 ? "on its way" : "leaning that way"}</span>
                </span>
              </Link>
            </li>
          ) : null}
        </ol>
        {one && (
          <div className={`h-told${one.className.includes("h-dn") ? " h-over" : ""}${Number(one.style["--s"]) < 0.2 ? " h-first" : ""}`} style={one.style as React.CSSProperties}>
            <p id="h-told">
              <span>{day(one.at.length < 5 ? undefined : one.at) || one.at}</span>
              <b>{one.title}</b>
              {one.text}
            </p>
          </div>
        )}
      </div>
    </>
  );
});
