/**
 * updates/TargetLine.tsx — the line of targets: a mark for each at its place in time, with its number in the list under it. The
 * list says the same in words, so the drawing itself is not read out.
 */

import { DAY, day, inMonths, month, startOf } from "./dates";
import type { Target } from "./facts";

const WIDTH = 1120;
const HEIGHT = 122;
const SIDE = 20;
const BASE = 82;
const NUMBERS = 46;
/** How far apart two marks lie at least on one level, and how high a level is. */
const NEAR = 5;
const LEVEL = 9.5;
/** What the name of a month takes with its year, and what a digit does. */
const NAME = 66;
const DIGIT = 7.2;

interface Label {
  readonly x: number;
  readonly room: number;
  /** One that has a great weight stays where it is, and the others make way. */
  readonly weight: number;
}

/** Places for labels that would lie on one another: in the same order, each with its room, and as near to its mark as that allows. */
function apart(labels: readonly Label[]): number[] {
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

/** Marks of one place are stacked, so that none hides another. The farther its number lies, the lower a mark: then no two leads cross. */
function stacked(marks: readonly { readonly x: number; readonly label: number }[]): number[] {
  const levels: number[][] = [];
  const level: number[] = [];
  const far = (i: number) => Math.abs(marks[i].label - marks[i].x);
  for (const i of marks.map((_, i) => i).sort((a, b) => far(b) - far(a))) {
    const free = levels.findIndex((taken) => taken.every((x) => Math.abs(x - marks[i].x) >= NEAR));
    level[i] = free < 0 ? Math.min(levels.length, 2) : free;
    (levels[level[i]] ??= []).push(marks[i].x);
  }
  return level;
}

/** It begins with the month of its first target or with today's, whichever is earlier, and ends a month after its last. */
export function TargetLine({ targets, now, isPast }: { targets: readonly Target[]; now: number | null; isPast: (t: Target, now: number | null) => boolean }) {
  const places = targets.map((t) => inMonths(Date.parse(t.at) + DAY / 2));
  const today = now === null ? null : inMonths(now);
  const from = Math.floor(Math.min(...places, today ?? Infinity));
  const to = Math.floor(Math.max(...places)) + 2;
  const wide = (WIDTH - 2 * SIDE) / (to - from);
  const x = (at: number) => SIDE + (at - from) * wide;
  const here = today !== null && today < to ? x(today) : null;

  /* as many names of months as there is room for, January always among them */
  const every = [1, 2, 3, 4, 6].find((n) => n * wide >= NAME) ?? 12 * Math.ceil(NAME / (12 * wide));
  const months = Array.from({ length: to - from }, (_, i) => from + i).filter((m) => m % every === 0);

  const fixed = [0, WIDTH, ...(here === null ? [] : [here])].map((at) => ({ x: at, room: 6, weight: 1e6, i: -1 }));
  const labels = [...fixed, ...places.map((at, i) => ({ x: x(at), room: DIGIT * `${i + 1}`.length + 4, weight: 1, i }))].sort((a, b) => a.x - b.x || a.i - b.i);
  const spots = apart(labels);
  const spot = new Map(labels.map(({ i }, n) => [i, spots[n]]));
  const marks = targets.map((t, i) => ({ t, i, x: x(places[i]), label: spot.get(i) ?? 0, past: isPast(t, now) || undefined }));
  const height = stacked(marks).map((level) => BASE - LEVEL * level);

  return (
    <svg className="u-line" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH} height={HEIGHT} aria-hidden="true">
      <path className="u-base" d={`M${SIDE} ${BASE}H${WIDTH - SIDE}`} />
      {here !== null && <path className="u-gone" d={`M${SIDE} ${BASE}H${here}`} />}
      {months.map((m, i) => (
        <g key={m}>
          <path d={`M${x(m)} ${BASE - 6}v12`} />
          <text x={x(m) + 4} y={BASE + 26}>
            {month(startOf(m))}
            {(i === 0 || m % 12 === 0) && ` ${Math.floor(m / 12)}`}
          </text>
        </g>
      ))}
      {marks.map(({ t, i, x, label, past }) => (
        <path key={i} data-kind={t.kind} data-past={past} d={`M${x} ${height[i]}L${label} ${NUMBERS + 4}`} />
      ))}
      {marks.map(({ t, i, x, label, past }) => (
        <a key={i} href={`#target-${i + 1}`} tabIndex={-1} data-kind={t.kind} data-past={past}>
          <title>{`${t.label}: ${t.text}`}</title>
          <Mark kind={t.kind} x={x} y={height[i]} />
          <text x={label} y={NUMBERS} textAnchor="middle">
            {i + 1}
          </text>
        </a>
      ))}
      {here !== null && now !== null && (
        <g className="u-today">
          <path d={`M${here} 18V${BASE + 10}`} />
          <circle cx={here} cy={BASE} r={5} />
          <text x={here < WIDTH - 110 ? here + 7 : here - 7} y={13} textAnchor={here < WIDTH - 110 ? "start" : "end"}>
            today, {day(now)}
          </text>
        </g>
      )}
    </svg>
  );
}

function Mark({ kind, x, y }: { kind: Target["kind"]; x: number; y: number }) {
  if (kind === "target") return <circle cx={x} cy={y} r={4.5} />;
  if (kind === "outside") return <path d={`M${x} ${y - 6}l6 6l-6 6l-6 -6z`} />;
  return <rect x={x - 4} y={y - 4} width={8} height={8} />;
}
