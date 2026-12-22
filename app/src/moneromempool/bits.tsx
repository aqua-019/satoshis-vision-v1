/** moneromempool/bits.tsx — the two small marks every cell of the page uses, and how the page is scrolled. */

import { DASH, tierRank, type Src, type TierLabel } from "./model";

/** Where a figure came from. */
export function Chip({ src }: { src: Src }) {
  return (
    <span className="mm-pv" data-src={src}>
      <i aria-hidden="true" />
      {src}
    </span>
  );
}

/**
 * Scrolls the page: its own scroller on a wide screen, the window on a narrow one. Only one of the two can move.
 *
 * NEVER BY `scrollIntoView`. That moves every box around the page as well, and those hide what they cut off:
 * the site's header was pushed out of view for good, because no reader can scroll them back.
 */
export function scrollPage(page: HTMLElement, by: number) {
  page.scrollBy(0, by);
  window.scrollBy(0, by);
}

/** Scrolls the page until `el` is well in view, or until it is in the middle. On a phone the site's tab bar covers the last 60 px. */
export function bring(el: HTMLElement, middle = false) {
  const page = el.closest<HTMLElement>("[data-mm-root]");
  if (!page) return;
  const p = page.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const above = r.top - Math.max(p.top, 0);
  const below = r.bottom - Math.min(p.bottom, window.innerHeight);
  scrollPage(page, middle ? (above + below) / 2 : Math.min(above - 64, 0) || Math.max(below + 64, 0));
}

/** A fee tier: its colour as a swatch and its name in ink, because two of the four colours are too dark to read as text. */
export function Tier({ tier }: { tier: TierLabel | null }) {
  return tier === null ? (
    <span>{DASH}</span>
  ) : (
    <span className="mm-tier" data-tier={tierRank(tier)}>
      <i aria-hidden="true" />
      {tier}
    </span>
  );
}
