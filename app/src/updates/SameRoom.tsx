/**
 * updates/SameRoom.tsx — keeps the first screen in its place while newer facts take over.
 *
 * The answer comes when a reader is looking at the headline, and its words are seldom as long as the ones that stood there. So
 * each part keeps the height it had. Shorter words leave some of it free, longer ones are set smaller until they fit, all of one
 * kind alike, and only what cannot fit takes the room it needs. At another width everything is laid out afresh.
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
    return PARTS.map(([part, words, least]) => {
      const all = [...this.box.current!.querySelectorAll<HTMLElement>(part)];
      return { all, words: all.flatMap((el) => (part === words ? el : (el.querySelector<HTMLElement>(words) ?? []))), least };
    });
  }

  /** React calls this after the new words are worked out and before they stand on the page. */
  override getSnapshotBeforeUpdate(before: Props) {
    return before.facts === this.props.facts ? null : this.parts().map(({ all }) => all.map((el) => el.getBoundingClientRect().height));
  }

  override componentDidUpdate(_before: Props, _state: unknown, rooms: number[][] | null) {
    if (!rooms) return;
    this.width = window.innerWidth;
    this.parts().forEach(({ all, words, least }, kind) => {
      const room = rooms[kind];
      const set = (size: string) => words.forEach((w) => (w.style.fontSize = size));
      const fit = () => all.every((el, i) => el.getBoundingClientRect().height < room[i] + 1);
      all.forEach((el, i) => (el.style.minHeight = `${room[i]}px`));
      set("");
      for (let size = parseFloat(getComputedStyle(words[0]).fontSize) - 0.5; !fit() && size >= least; size -= 0.5) set(`${size}px`);
      if (!fit()) set("");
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
    for (const { all, words } of this.parts()) {
      for (const el of all) el.style.minHeight = "";
      for (const el of words) el.style.fontSize = "";
    }
  };

  override render() {
    return <div ref={this.box}>{this.props.children}</div>;
  }
}
