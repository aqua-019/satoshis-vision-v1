/**
 * nav/useMapKey.ts: whether the map behind "All pages" is open, and the keys
 * that open and close it, ⌘K and Ctrl K.
 *
 * It is apart from nav/AllPages.tsx because it has to listen before that script
 * is there. Escape, the focus and the scroll are the dialog's own
 * (pages/future/V6Modal.tsx).
 */

import * as React from "react";

function isEditable(el: Element | null): boolean {
  return el instanceof HTMLElement && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

export function useMapKey(): [open: boolean, setOpen: (open: boolean) => void] {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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

  return [open, setOpen];
}
