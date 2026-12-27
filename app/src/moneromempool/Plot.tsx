/**
 * moneromempool/Plot.tsx — what the six cells of MM-5 are made of: a head, and a picture that can be
 * read out part by part (XMRIRISH-20261223-37).
 *
 * A PICTURE IS ELEMENTS, NOT A CANVAS. So its words are the page's own text, nothing in it has to ask for
 * an animation frame, and under reduced motion there is nothing to leave out. It is drawn again when its
 * data, its width or what is read out changes. Off the screen it stays as it was drawn last.
 */

import * as React from "react";
import { observeDrawable } from "@/design/usePageActive";
import type { Src } from "./model";
import { Chip, useSteps } from "./bits";

/** Whether an element is on the screen, in a tab that is in front. */
export function useSeen<T extends Element>(): [React.RefObject<T>, boolean] {
  const ref = React.useRef<T>(null);
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => (ref.current ? observeDrawable(ref.current, setSeen) : undefined), []);
  return [ref, seen];
}

/** What `make` drew last. It draws again once it is another function, which it is when what it draws has changed, and only while it is `seen`. */
export function Drawn({ seen, make }: { seen: boolean; make: () => React.ReactNode }) {
  const last = React.useRef<{ make: unknown; art: React.ReactNode }>({ make: null, art: null });
  if (seen && last.current.make !== make) last.current = { make, art: make() };
  return <>{last.current.art}</>;
}

/**
 * A cell's name, where its figures come from, and its switch. The line under it says what the cell shows, or, in its
 * place, what is to be said about the figures now, so that nothing below it moves when there is something to say.
 */
export function Head({ id, title, src, from = "Sources of this cell", gloss, note, children }: { id: string; title: string; src: readonly Src[]; from?: string; gloss: string; note: string; children?: React.ReactNode }) {
  return (
    <>
      <div className="mm-hd">
        <h2 className="mm-t" id={id}>
          {title}
        </h2>
        <span className="mm-from" role="group" aria-label={from}>
          {src.map((s) => (
            <Chip key={s} src={s} />
          ))}
        </span>
        {children ? <span className="mm-rt">{children}</span> : null}
      </div>
      <p className="mm-gs">{note ? <span className="mm-note">{note}</span> : gloss}</p>
    </>
  );
}

/** One of a few, by name. */
export function Switch<T extends string>({ label, name, all, on, set }: { label: string; name: string; all: readonly T[]; on: T; set: (to: T) => void }) {
  return (
    <span className="mm-seg" role="group" aria-label={label} data-mm-seg={name}>
      {all.map((x) => (
        <button key={x} type="button" aria-pressed={x === on} onClick={() => set(x)}>
          {x}
        </button>
      ))}
    </span>
  );
}

export type Draw = (w: number, h: number) => React.ReactNode;
export interface PlotProps {
  /** For `data-mm-plot`. How high it is stands in the stylesheet, by this name. */
  name: string;
  /** Its main figures. */
  label: string;
  /** Its parts, in the order the keys go through them. */
  ids: readonly string[];
  /** The keys start at the last part: in a row of times that is now. */
  latest?: boolean;
  /** What is said of a part, the same by mouse, touch and keyboard. */
  words: (id: string) => string;
  /** The part at a point, px from the picture's top left corner. */
  part: (x: number, y: number, w: number, h: number) => string | undefined;
  /** The part that is read out. */
  on: string | null;
  setOn: (id: string | null) => void;
  /** A click, a tap or Enter on a part opens it. */
  onOpen?: (id: string, from: HTMLElement) => void;
  /** The line under it, while nothing is read out. Null where the cell has a place of its own for what is. */
  hint: string | null;
  /** Why there is no picture. It stands in the picture's place. */
  none?: React.ReactNode;
  /** The picture, `w` by `h` px: another function once it is another picture. `mark`: what shows the part that is read out. */
  draw: Draw;
  mark: Draw;
  /** It is so big now, px. */
  sized?: (w: number, h: number) => void;
}

/**
 * One stop for the Tab key. Where a part can be opened it is a button, and a status line says the part that is stood at.
 * Where there is nothing to open it is a slider, which says its value itself.
 */
export function Plot({ name, label, ids, latest = false, words, part, on, setOn, onOpen, hint, none, draw, mark, sized }: PlotProps) {
  const [box, seen] = useSeen<HTMLDivElement>();
  const [w, setW] = React.useState(0);
  const [h, setH] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      setW(el.clientWidth);
      setH(el.clientHeight);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [box]);
  React.useEffect(() => sized?.(w, h), [sized, w, h]);
  const art = React.useCallback(() => draw(w, h), [draw, w, h]);
  const marked = React.useCallback(() => mark(w, h), [mark, w, h]);
  const steps = useSteps(
    () => ids,
    (id) => {
      setOn(id);
      return id === null ? "" : words(id);
    },
    onOpen,
    latest,
  );
  const under = (e: React.MouseEvent<HTMLElement>): string | undefined => {
    const r = e.currentTarget.getBoundingClientRect();
    return part(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
  };
  const point = (e: React.PointerEvent<HTMLElement>) => {
    const to = under(e) ?? null;
    if (to !== on) setOn(to);
  };
  const at = on !== null && ids.includes(on) ? on : null;
  const stood = at ?? ids[latest ? ids.length - 1 : 0];
  const there = w > 0 && h > 0 && seen;
  const same = {
    className: "mm-plot",
    "data-mm-plot": name,
    "aria-label": label,
    ...steps.on,
    onPointerDown: point,
    onPointerMove: point,
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType !== "touch") setOn(null);
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => steps.press(e, under(e)),
    children: (
      <>
        <Drawn seen={there} make={art} />
        <Drawn seen={there} make={marked} />
      </>
    ),
  };
  return (
    <>
      <div className="mm-plw" data-plot={name} ref={box}>
        {none || !ids.length ? (
          <div className="mm-nil" data-mm-none={name}>
            {none}
          </div>
        ) : onOpen ? (
          <button type="button" {...same} />
        ) : (
          <div role="slider" tabIndex={0} aria-valuemin={1} aria-valuemax={ids.length} aria-valuenow={ids.indexOf(stood) + 1} aria-valuetext={words(stood)} {...same} />
        )}
      </div>
      {hint === null ? null : (
        <p className="mm-pt" data-mm-point={name}>
          {none ? "" : at === null ? hint : words(at)}
        </p>
      )}
      {onOpen ? (
        <span className="sr-only" role="status" data-mm-told={name}>
          {steps.said}
        </span>
      ) : null}
    </>
  );
}

/** A word in a picture, px from its sides. `mid`: around `left`. `over`: it can lie over what is drawn, so it brings its own ground. */
export function Word({ children, mid, over, ...at }: { left?: number; right?: number; top?: number; bottom?: number; mid?: boolean; over?: boolean; children: React.ReactNode }) {
  return (
    <span className="mm-w" data-mid={mid ? 1 : undefined} data-over={over ? 1 : undefined} style={at}>
      {children}
    </span>
  );
}
