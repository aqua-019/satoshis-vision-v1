/** The labels over the picture. They come with a script of their own, so they are looked up by name. */
export const labels = () => [...document.getElementsByClassName("hang")] as HTMLElement[];

type Line = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
/** From when on two lines count as near, and how far one may stand in the empty edge of the other's box. In pixels. */
const NEAR = 12, AIR = 2;

/**
 * How far each has to give way downwards, so that it stands below those before it in the list. Where `end` leaves no
 * room for that, those before it go up. The nearer two come, the more of the way they go: so nothing jumps while the
 * picture moves.
 */
export function giveWay(all: Line[][], end: number): number[] {
  const down: number[] = all.map(() => 0);
  /** How far i still reaches into j, which stands below it. Below zero it does not. */
  const into = (i: number, j: number) => {
    let far = -Infinity;
    for (const a of all[i]) for (const b of all[j]) {
      const near = Math.min(1, (Math.min(a.right, b.right) - Math.max(a.left, b.left) + NEAR) / NEAR);
      if (near > 0) far = Math.max(far, near * (a.bottom + down[i] - b.top - AIR) - (down[j] > 0 ? 1 : near) * down[j]);
    }
    return far;
  };
  for (let j = 1; j < all.length; j++) for (let i = 0; i < j; i++) down[j] += Math.max(0, into(i, j));
  for (let j = all.length - 1; j >= 0; j--) {
    down[j] = Math.min(down[j], end - Math.max(...all[j].map((b) => b.bottom)));
    for (let i = 0; i < j; i++) down[i] -= Math.max(0, into(i, j));
  }
  return down;
}

/** No label lies on another, where a part of it would read as something else. First the one gives way that hangs lower in the still. */
export function apart(): void {
  // there the numbers stand below the picture
  if (innerWidth < 1180) return;
  const ink = document.createRange(), high = (el: HTMLElement) => +el.style.getPropertyValue("--y"), was = (el: HTMLElement) => parseFloat(el.style.getPropertyValue("--down")) || 0;
  const all = labels().sort((a, b) => high(a) - high(b));
  // the lines of each, where they are without giving way
  const lines = all.map((el) => [...el.childNodes].flatMap((n) => {
    ink.selectNodeContents(n);
    return [...ink.getClientRects()].map((r) => ({ left: r.left, right: r.right, top: r.top - was(el), bottom: r.bottom - was(el) }));
  }));
  const end = all[0]?.closest(".stage")?.getBoundingClientRect().bottom ?? 0;
  giveWay(lines, end - 4).forEach((d, i) => { if (Math.abs(d - was(all[i])) > 0.05) all[i].style.setProperty("--down", d.toFixed(1) + "px"); });
}
