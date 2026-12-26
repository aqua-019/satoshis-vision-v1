/**
 * updates/SamePlace.tsx — keeps what is being read in its place while newer facts take over.
 *
 * They change the height of what stands above it. Safari does not make up for that, and a browser that does holds on to the first
 * thing in view, which can lie under the strip. So the page is scrolled by as much as what is read has moved.
 */

import * as React from "react";

interface Props {
  /** The state of the facts. Another one is another page. */
  readonly of: unknown;
  readonly children: React.ReactNode;
}

/** How far under the strip the reading begins: there stands a heading that a link has led to. In pixels. */
const UNDER = 28;
/** From a gap between two things the next try goes so far down and to the right. */
const STEP = 24;

export class SamePlace extends React.Component<Props> {
  /** React calls this before the new words stand on the page: what is read, from the smallest part of it up to the page, and where. */
  override getSnapshotBeforeUpdate(before: Props) {
    const strip = document.querySelector(".u-strip");
    const page = strip?.closest(".upd");
    if (before.of === this.props.of || !strip || !page) return null;
    if (strip.closest("main")!.scrollTop + window.scrollY === 0) return null; // the start of the page stays its start
    const under = Math.max(0, strip.getBoundingClientRect().bottom) + UNDER; // it ends with the facts, and there is more below them
    for (let by = 0; by < 10 * STEP; by += STEP) {
      const read = document.elementsFromPoint(window.innerWidth / 4 + by, under + by).filter((el) => page.contains(el));
      const places = read.map((el) => ({ el, was: el.getBoundingClientRect() }));
      if (places[0]?.was.height < window.innerHeight) return places;
    }
    return null;
  }

  override componentDidUpdate(_before: Props, _state: unknown, places: { el: Element; was: DOMRect }[] | null) {
    const place = places?.find(({ el }) => el.isConnected);
    const by = place ? place.el.getBoundingClientRect().top - place.was.top : 0;
    if (!by) return;
    // above 768 px the site's `main` scrolls, and below it the window
    place!.el.closest("main")!.scrollBy(0, by);
    window.scrollBy(0, by);
  }

  override render() {
    return this.props.children;
  }
}
