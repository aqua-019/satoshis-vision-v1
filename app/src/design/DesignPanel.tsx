/**
 * design/DesignPanel.tsx — the ⌘ DESIGN trigger + popover.
 *
 * Exactly two knobs, mirroring design/VisualContext.tsx: Theme (classic /
 * phosphor / indigo, via <ThemeToggle/> — see design/ThemeToggle.tsx) and
 * Ambient (calm / busy / chaotic). This is NOT a general tweaks panel — see
 * PORTING.md's "what's deliberately NOT in this repo".
 *
 * layout/NavTop.tsx renders <DesignPanel /> as the LAST CHILD of
 * `.ticker-strip`. That placement is required, not cosmetic — see
 * styles-legibility.css's "topbar overflow guard": `.ticker-strip >
 * :last-child { flex-shrink: 0 }` protects exactly that slot, and a 5th
 * direct child of `.topbar` itself would spill into an implicit grid track
 * the overflow guard doesn't know about.
 *
 * a11y: native `<input type="radio">` groups (full keyboard semantics —
 * arrow keys, native `checked` state — for free, rather than hand-rolling
 * `role="radiogroup"` behaviour), Escape-to-close + focus-return mirroring
 * the idiom at layout/NavTop.tsx:41 and pages/future/V6Modal.tsx:62 (a
 * document-level keydown listener; this is a small popover, not a modal, so
 * it does not need V6Modal's full focus trap).
 */

import * as React from "react";
import { useVisual, type AmbientKey } from "./VisualContext";
import { RadioChoiceGroup, ThemeToggle } from "./ThemeToggle";

const PANEL_ID = "design-panel-popover";

const AMBIENT_OPTIONS: ReadonlyArray<{ value: AmbientKey; label: string }> = [
  { value: "calm", label: "Calm" },
  { value: "busy", label: "Busy" },
  { value: "chaotic", label: "Chaotic" },
];

const POPOVER_BOX: React.CSSProperties = {
  position: "absolute", top: "calc(100% + 8px)", right: 0, zIndex: 60,
  minWidth: 190, padding: 14, display: "flex", flexDirection: "column", gap: 14,
};
const TRIGGER_BTN: React.CSSProperties = { appearance: "none", cursor: "pointer", background: "transparent", font: "inherit" };

export function DesignPanel() {
  const { ambient, setAmbient } = useVisual();
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); triggerRef.current?.focus(); } };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <button
        ref={triggerRef}
        type="button"
        className="pill"
        data-testid="design-panel-trigger"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => setOpen((v) => !v)}
        style={TRIGGER_BTN}
      >
        ⌘ DESIGN
      </button>
      {open ? (
        <div id={PANEL_ID} ref={panelRef} className="panel" style={POPOVER_BOX}>
          <ThemeToggle />
          <RadioChoiceGroup legend="Ambient" groupName="ambient" idPrefix="design-panel-ambient" options={AMBIENT_OPTIONS} value={ambient} onChange={setAmbient} />
        </div>
      ) : null}
    </div>
  );
}
