/**
 * updates/apart.ts — places for things that belong to a point on a line and would lie on one another there.
 */

export interface Label {
  readonly x: number;
  readonly room: number;
  /** One that has a great weight stays where it is, and the others make way. */
  readonly weight: number;
}

/** Places for labels that would lie on one another: in the same order, each with its room, and as near to its mark as that allows. */
export function apart(labels: readonly Label[]): number[] {
  let taken = 0;
  const before = labels.map(({ room }, i) => (taken += i ? (labels[i - 1].room + room) / 2 : 0));
  const groups: { sum: number; weight: number; n: number }[] = [];
  labels.forEach(({ x, weight }, i) => {
    let g = { sum: (x - before[i]) * weight, weight, n: 1 };
    for (let left = groups.at(-1); left && left.sum / left.weight > g.sum / g.weight; left = groups.at(-1)) {
      groups.pop();
      g = { sum: left.sum + g.sum, weight: left.weight + g.weight, n: left.n + g.n };
    }
    groups.push(g);
  });
  return groups.flatMap((g) => Array<number>(g.n).fill(g.sum / g.weight)).map((x, i) => x + before[i]);
}
