/** What a name in the address opens. */
import type * as React from "react";
import { SIMS } from "./list";

export interface Opened {
  id: string;
  /** For the wall: the name as it may be shown. */
  asked: string;
}
type Load = () => Promise<{ default: React.ComponentType<Opened> }>;

/** The build finds every folder with a form in it, so that no list has to name one. */
const forms = import.meta.glob<{ default: React.ComponentType<Opened> }>("./*/form.tsx");
const old: Load = () => import("./old");
const wall: Load = () => import("../simulators/page");

export const isSim = (id: string): boolean => SIMS.some((s) => s.id === id);
/** Its folder; without one the simulator of old; and where none has that name, the wall. */
export const opens = (id: string): Load => forms[`./${id}/form.tsx`] ?? (isSim(id) ? old : wall);

/** To the top of the page, for eyes and keys. From 769 px on `main` scrolls and not the window. */
export function toTop(): void {
  const main = document.getElementById("main");
  main?.scrollTo(0, 0);
  window.scrollTo(0, 0);
  main?.focus({ preventScroll: true });
}
