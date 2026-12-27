/**
 * nav/useMapKey.ts: whether the map behind "All pages" is open, the keys that
 * open and close it, ⌘K and Ctrl K, and Back, which closes it.
 *
 * It is apart from nav/AllPages.tsx because it has to listen before that script
 * is there. The focus and the scroll are the dialog's own
 * (pages/future/V6Modal.tsx).
 */

import * as React from "react";

import { cameFor } from "./usePrefetch";

/** What the map is called where a page is loaded anew for it. */
export const MAP = "map";

function isEditable(el: Element | null): boolean {
  return el instanceof HTMLElement && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

/** Back and Forward change the page under the map, and on a phone Back is how a reader leaves what fills the screen. So they close
 *  the map, and before the router hears of them: the map gives the focus back to its button, and then the page that comes takes it.
 *  At module scope, because listeners on the window are called in the order they were added. */
let shut: (() => void) | null = null;
if (typeof window !== "undefined") window.addEventListener("popstate", () => shut?.());

export function useMapKey(): [open: boolean, setOpen: (open: boolean) => void] {
  const [open, setOpen] = React.useState(() => cameFor(MAP));

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (open && e.key === "Escape") setOpen(false); // the dialog does so too, but its script may still be on its way
      if (e.key.toLowerCase() !== "k" || (!e.metaKey && !e.ctrlKey)) return;
      if (!open) {
        // Another field of the page keeps what the reader types into it,
        // and no dialog opens on top of another one.
        if (isEditable(document.activeElement)) return;
        if (document.querySelector('[role="dialog"]')) return void e.preventDefault();
      }
      e.preventDefault();
      setOpen(!open);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    shut = () => setOpen(false);
    return () => void (shut = null);
  }, [open]);

  return [open, setOpen];
}
