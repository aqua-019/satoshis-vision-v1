/**
 * updates/SameRoom.tsx — keeps the first screen in its place while newer facts take over.
 *
 * The answer comes when a reader is looking at the headline, and its words are seldom as long as the ones that stood there. So
 * each part keeps the height it had. Shorter words leave some of it free, longer ones are set smaller until they fit, and only
 * what cannot fit takes the room it needs. At another width everything is laid out afresh.
 */

import * as React from "react";
import type { Facts } from "./facts";

/** The parts, the words in each that give way, and how small they may get, in pixels. */
const PARTS = [
  ["h1", "h1", 24],
  [".u-verdict", "span:last-child", 12.5],
  [".u-brief button", "span span", 12.5],
] as const;

interface Props {
  readonly facts: Facts;
  readonly children: React.ReactNode;
}

export class SameRoom extends React.Component<Props> {
  private readonly box = React.createRef<HTMLDivElement>();
  private width = 0;

  private parts() {
    return PARTS.flatMap(([part, words, least]) =>
      [...this.box.current!.querySelectorAll<HTMLElement>(part)].map((el) => ({ el, words: part === words ? el : el.querySelector<HTMLElement>(words), least })),
    );
  }

  /** React calls this after the new words are worked out and before they stand on the page. */
  override getSnapshotBeforeUpdate(before: Props) {
    return before.facts === this.props.facts ? null : this.parts().map(({ el }) => el.getBoundingClientRect().height);
  }

  override componentDidUpdate(_before: Props, _state: unknown, rooms: number[] | null) {
    if (!rooms) return;
    this.width = window.innerWidth;
    this.parts().forEach(({ el, words, least }, i) => {
      el.style.minHeight = `${rooms[i]}px`;
      if (!words) return;
      words.style.fontSize = "";
      const fits = () => el.getBoundingClientRect().height < rooms[i] + 1;
      for (let size = parseFloat(getComputedStyle(words).fontSize) - 0.5; !fits() && size >= least; size -= 0.5) words.style.fontSize = `${size}px`;
      if (!fits()) words.style.fontSize = "";
    });
  }

  override componentDidMount() {
    window.addEventListener("resize", this.free);
  }

  override componentWillUnmount() {
    window.removeEventListener("resize", this.free);
  }

  private readonly free = () => {
    if (!this.width || this.width === window.innerWidth) return;
    this.width = 0;
    for (const { el, words } of this.parts()) {
      el.style.minHeight = "";
      if (words) words.style.fontSize = "";
    }
  };

  override render() {
    return <div ref={this.box}>{this.props.children}</div>;
  }
}
