/**
 * layout/PageShell.tsx — the single content-container primitive every routed page
 * renders inside (and `PageHeader`, which lives alongside it in the eager entry).
 *
 * SiteLayout (layout/SiteLayout.tsx) owns the persistent page chrome (NavTop,
 * NetRail, Footer, ArtBackground, `<main id="main">`) and reads per-route chrome
 * settings (`rail`, `fluid`, `bg`, `scan`) from `routes/shell.ts`. PageShell owns
 * only the centred content column inside `#main`. Before this existed each page
 * hand-rolled its own `maxWidth` + padding, which produced eight unrelated widths
 * (1080 … 1720) and a 538px swing between sibling tabs with identical chrome.
 * Width is now a content-type decision picked from three tiers (see PAGE_W), not
 * an accident of authorship.
 *
 * PADDING AND MAX-WIDTH ARE NOT EMITTED INLINE — the component ships only `className` and
 * `data-w`, and `styles.css` owns the geometry via `.page-shell` / `.page-shell[data-w=…]`.
 * This is load-bearing, not stylistic. An inline declaration cannot be beaten by any class
 * rule, so the mobile layer was reduced to string-matching the padding literal it needed to
 * override (`.main [style*="padding: 32px 48px"]` and friends) — which silently missed every
 * page whose literal drifted, and left a `padding: … !important` of the old Home fighting an
 * inline value forever. Keeping geometry in the sheet is what retires those hacks. If a page
 * needs to bend the container, pass `className` and add a rule; do not reach for `style`.
 *
 * PAGE_W is the numeric contract. The TS constant and the `[data-w]` rules in styles.css are
 * two halves of the same fact, and `verify-pageshell.mjs` asserts the live DOM against PAGE_W
 * at 1920 so they cannot drift apart. Change one, change both.
 *
 * There is deliberately NO `<Section>` primitive here. Three abstractions already cover the
 * kicker + heading + body pattern — `PageHeader` (below), `EduChapter` (EduAtoms.tsx)
 * and SourcesPage's local `SourceSection` — and most remaining `kicker` uses are inline labels
 * inside cards and table headers, not sections. A fourth wrapper would be a rename, not a
 * primitive. Section rhythm is instead the shell's single `gap`.
 *
 * RAIL RATCHET IS NOW A ROUTE-TABLE DECISION (D0721). `routes/shell.ts` declares which
 * routes show the left telemetry rail, and `SiteLayout` applies the inline
 * `gridTemplateColumns: "1fr"` ratchet on `.shell` whenever `rail` is false, so no media
 * query, class rule or `!important` can restore a rail on a rail-hidden route. CSS may only
 * take a rail away below 1280px (pairing `.shell > .rail { display:none }` with
 * `.shell { grid-template-columns: 1fr }`, or `.main` auto-places into the 260px track).
 */

import * as React from "react";

/** Container tier. `"fluid"` is a width value rather than a separate prop so `width` is never meaningless. */
export type PageWidth = "wide" | "standard" | "reading" | "fluid";

/**
 * Max-width in px per tier — mirrored by `.page-shell[data-w="…"]` in styles.css.
 * `"fluid"` is absent by construction: it renders no container, so it has no width.
 */
export const PAGE_W: Record<Exclude<PageWidth, "fluid">, number> = {
  wide: 1680,
  standard: 1440,
  reading: 1180,
};

export interface PageShellProps {
  /** Container tier (default `"standard"`). `"fluid"` renders no container element at all. */
  width?: PageWidth;
  /** Extra class on the container, for the rare page that must bend the geometry. Ignored when fluid. */
  className?: string;
  children: React.ReactNode;
}

export function PageShell({ width = "standard", className, children }: PageShellProps) {
  return width === "fluid" ? (
    <>{children}</>
  ) : (
    <div className={"page-shell" + (className ? " " + className : "")} data-w={width}>
      {children}
    </div>
  );
}

/** Standard page header. Title supports inline HTML (for accent `<em>`). */
export interface PageHeaderProps {
  kicker?: React.ReactNode;
  title: string;
  sub?: React.ReactNode;
  right?: React.ReactNode;
}

export function PageHeader({ kicker, title, sub, right }: PageHeaderProps) {
  return (
    <header style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24, padding: "4px 0 14px", borderBottom: "1px solid var(--rule)" }}>
      <div>
        {kicker ? <div className="kicker">{kicker}</div> : null}
        {/* id="page-title" — the <main> landmark's accessible name, and what
            routes/RouteAnnouncer.tsx reads to name the route it just entered.
            One edit, nine pages. */}
        <h1 id="page-title" className="serif" style={{ margin: "6px 0 4px", fontSize: 34, fontWeight: 500, letterSpacing: "-0.01em", color: "var(--ink-100)" }}>
          <span dangerouslySetInnerHTML={{ __html: title }} />
        </h1>
        {sub ? <p className="mono dim" style={{ margin: 0, fontSize: "var(--fs-mono)", letterSpacing: "0.04em" }}>{sub}</p> : null}
      </div>
      {right ? <div style={{ display: "flex", gap: 10, alignItems: "center" }}>{right}</div> : null}
    </header>
  );
}
