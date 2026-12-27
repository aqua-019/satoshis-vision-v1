/**
 * updates/Drawing.tsx — the small drawing on the card of each change, by its id. It shows the idea and nothing the card does not
 * say, so a screen reader is not told of it. It carries words and no figures. Where these can change, in the strengths, the
 * addresses and the audits, they are of the facts.
 */

import * as React from "react";
import { apart } from "./apart";
import type { Tone } from "./facts";
import { useFacts } from "./useFacts";

const MARK = "var(--tx)";
const REST = "rgba(245, 239, 230, 0.35)";
const DONE = "var(--g)";
const REAL = "var(--g2)";
const RISK = "var(--d)";

/** Dots as one line that has only ends, so that hundreds of them are one element. */
const dots = (at: readonly (readonly [x: number, y: number])[]) => at.map(([x, y]) => `M${+x.toFixed(1)} ${+y.toFixed(1)}h0`).join("");

/** Points strewn over a box, the same ones in every browser and in the static page. */
function strewn(n: number, x: number, y: number, width: number, height: number, seed: number) {
  const next = () => (seed = (seed * 1_664_525 + 1_013_904_223) >>> 0) / 2 ** 32;
  return Array.from({ length: n }, (): [number, number] => [x + next() * width, y + next() * height]);
}

/** Small boxes in columns, one for each word of a seed. Their round line makes them a pixel larger on each side. */
const words = (columns: number, rows: number, x: number, y: number, step: number, width: number) =>
  Array.from({ length: columns * rows }, (_, i) => `M${x + (i % columns) * step} ${y + Math.floor(i / columns) * 16}h${width}v8h-${width}z`).join("");

const RING = Array.from({ length: 16 }, (_, i): [number, number] => [62 + Math.cos((i / 8) * Math.PI) * 30, 52 + Math.sin((i / 8) * Math.PI) * 30]);
const OUTPUTS = strewn(260, 164, 10, 120, 78, 31_790);
const RISING = Array.from({ length: 14 }, (_, i): [number, number] => [20 + i * 20, 78 - i * 4.4 - (i && i % 3 === 0 ? 3 : 0)]);
const PEERS = [-1.1, -0.55, 0, 0.55, 1.1].map((a) => [Math.cos(a) * 44, Math.sin(a) * 38] as const);

const DRAWINGS = new Map<string, React.ReactNode>([
  [
    "ring",
    <>
      <path stroke={REST} strokeWidth={6} d={dots(RING.filter((_, i) => i !== 3))} />
      <path stroke={REAL} strokeWidth={6} d={dots([RING[3]])} />
      <path stroke={REST} d="M112 52h34m-7-6 7 6-7 6" />
      <path stroke={DONE} strokeWidth={3.2} opacity={0.55} d={dots(OUTPUTS)} />
      <path stroke={REAL} strokeWidth={4} d={dots([OUTPUTS[77]])} />
      <text x={62} y={104}>
        a ring
      </text>
      <text x={224} y={104}>
        every output
      </text>
    </>,
  ],
  ["curves", <Strengths />],
  [
    "turnstile",
    <>
      <rect x={24} y={24} width={86} height={56} rx={8} stroke={REST} />
      <rect x={190} y={24} width={86} height={56} rx={8} stroke={DONE} />
      <path stroke={RISK} strokeWidth={2} strokeDasharray="4 5" strokeLinecap="butt" d="M150 16v72" />
      <path stroke={RISK} d="M116 52h66m-7-6 7 6-7 6" />
      <path stroke={REST} strokeWidth={4.8} d={dots(strewn(14, 36, 34, 62, 36, 31_779))} />
      <path stroke={REAL} strokeWidth={4.8} d={dots(strewn(5, 202, 34, 62, 36, 40_961))} />
      <text x={67} y={104}>
        old coins
      </text>
      <text x={233} y={104}>
        new pool
      </text>
    </>,
  ],
  ["addresses", <Addresses />],
  [
    "seeds",
    <>
      <path fill={MARK} stroke={MARK} strokeWidth={2} opacity={0.35} d={words(5, 5, 23, 13, 20, 14)} />
      <path stroke={REST} d="M132 52h30m-7-6 7 6-7 6" />
      <path fill={DONE} stroke={DONE} strokeWidth={2} d={words(4, 4, 183, 21, 24, 17)} />
      <text x={70} y={104}>
        legacy seed
      </text>
      <text x={228} y={104}>
        new seed
      </text>
    </>,
  ],
  [
    "fees",
    <>
      <rect x={70} y={72} width={54} height={16} rx={3} fill={REST} />
      <rect x={176} y={8} width={54} height={80} rx={3} fill={MARK} />
      <text x={97} y={104}>
        today
      </text>
      <text x={203} y={104}>
        next
      </text>
    </>,
  ],
  [
    "headers",
    <>
      <path stroke={REST} d="M74 66h16m52 0h16m52 0h16" />
      {[22, 90, 158, 226].map((x) => (
        <g key={x}>
          <rect x={x} y={46} width={52} height={40} rx={6} stroke={x < 226 ? REST : DONE} />
          <rect x={x + 6} y={52} width={40} height={8} rx={2} fill={x < 226 ? DONE : REAL} opacity={x < 226 ? 0.45 : 1} />
        </g>
      ))}
      <path stroke={DONE} d="M252 52v-22l-22-16m22 16 22-16" />
      <path stroke={REAL} strokeWidth={7} d="M252 30h0" />
      <text x={150} y={104}>
        tree root in every block header
      </text>
    </>,
  ],
  [
    "relay",
    <>
      <path stroke={REST} strokeWidth={3} d={PEERS.map(([x, y]) => `M70 50l${x.toFixed(1)} ${y.toFixed(1)}`).join("")} />
      <path stroke={REST} strokeWidth={8} d={dots(PEERS.map(([x, y]) => [70 + x, 50 + y]))} />
      <path stroke={MARK} strokeWidth={12} d="M70 50h0" />
      <path
        stroke={DONE}
        strokeDasharray="2 4"
        strokeLinecap="butt"
        d={PEERS.filter(([, y]) => y).map(([x, y]) => `M230 50l${x.toFixed(1)} ${y.toFixed(1)}`).join("")}
      />
      <path stroke={REAL} strokeWidth={3} d="M230 50h44" />
      <path stroke={DONE} strokeWidth={8} d={dots(PEERS.map(([x, y]) => [230 + x, 50 + y]))} />
      <path stroke={REAL} strokeWidth={12} d="M230 50h0" />
      <text x={84} y={104}>
        today
      </text>
      <text x={240} y={104}>
        relay v2
      </text>
    </>,
  ],
  [
    "blocks",
    <>
      <path stroke={DONE} strokeWidth={2} d={`M${RISING.map(([x, y]) => `${x} ${y.toFixed(1)}`).join("L")}`} />
      <path stroke={REAL} strokeWidth={5.2} d={dots(RISING)} />
      <text x={150} y={104}>
        block times may only move forward
      </text>
    </>,
  ],
  ["audits", <Audits />],
  [
    "postquantum",
    <>
      <rect x={24} y={18} width={200} height={28} rx={5} stroke={DONE} fill={DONE} fillOpacity={0.25} />
      <rect x={60} y={62} width={216} height={28} rx={5} stroke={RISK} strokeDasharray="4 4" strokeLinecap="butt" />
      <path stroke={REST} d="M40 46v30h14m-6-5 6 5-6 5" />
      <text x={124} y={36} style={{ fill: MARK }}>
        the fork
      </text>
      <text x={168} y={80} style={{ fill: MARK }}>
        fully post-quantum
      </text>
    </>,
  ],
]);

export const Drawing = React.memo(function Drawing({ of }: { of: string }) {
  return (
    <div className="u-drawing">
      <svg width={300} height={112} fill="none" strokeLinecap="round" strokeLinejoin="round" textAnchor="middle" aria-hidden="true">
        {DRAWINGS.get(of)}
      </svg>
    </div>
  );
});

/** What today's curves and the next ones hold, with and without the rumoured attack. */
function Strengths() {
  const { strength } = useFacts();
  const of = (id: string) => strength.find((s) => s.id === id);
  const [known, rumoured] = [of("known"), of("rumoured")];
  const bars = [
    { x: 52, ink: REST, bits: known?.today },
    { x: 104, ink: RISK, bits: rumoured?.today },
    { x: 182, ink: DONE, bits: known?.next },
    { x: 234, ink: REAL, bits: rumoured?.next },
  ];
  const most = Math.max(...bars.map((b) => b.bits ?? 0));
  return (
    <>
      {bars.map(({ x, ink, bits }) => {
        const height = bits ? (bits / most) * 63 : 0;
        return (
          bits && (
            <g key={x}>
              <rect x={x} y={88 - height} width={30} height={height} rx={3} fill={ink} />
              <text x={x + 15} y={82 - height}>
                {bits}
              </text>
            </g>
          )
        );
      })}
      <text x={93} y={104}>
        today
      </text>
      <text x={223} y={104}>
        next
      </text>
    </>
  );
}

/** One way that parts for each address scheme: taken, leaned to, or ending where it stands. */
function Addresses() {
  const { addresses } = useFacts().drawings;
  return (
    <>
      <path stroke={DONE} strokeWidth={2} d="M30 54h70" />
      {addresses.map(({ text, tone }, i) => {
        const down = -26 + (52 * i) / (addresses.length - 1);
        const way = `M100 54c30 0 28 ${down} 60 ${down}`;
        return (
          <g key={i} textAnchor="start">
            {tone === "open" ? (
              <path stroke={REST} d={`${way}m0-6v12`} />
            ) : (
              <path stroke={REAL} strokeWidth={2} strokeLinecap="butt" strokeDasharray={tone === "lean" ? "5 4" : undefined} d={way} />
            )}
            <text x={170} y={58 + down} style={tone === "open" ? undefined : { fill: REAL }}>
              {text}
            </text>
          </g>
        );
      })}
    </>
  );
}

const AUDITS: Record<Tone, string> = { done: "done", lean: "begun", open: "needed" };
/** What a letter of the drawings takes, and how wide they are. */
const LETTER = 7.8;
const WIDTH = 300;

/** The audits in their order, and under each run of one kind what that is. Words that would touch stand by turns over and under their marks. */
function Audits() {
  const { audits } = useFacts().drawings;
  const step = audits.length < 5 ? 72 : Math.min(56, 240 / (audits.length - 1));
  const marks = audits.map(({ text, tone }, i) => ({ text, tone, x: 152 + (i - (audits.length - 1) / 2) * step }));
  const touch = marks.some(({ text }, i) => i > 0 && ((text.length + marks[i - 1].text.length) / 2 + 0.5) * LETTER > step);
  const under = marks.filter((_, i) => !touch || i % 2 === 0);
  const over = marks.filter((_, i) => touch && i % 2 === 1);
  const starts = marks.flatMap(({ tone }, i) => (i > 0 && marks[i - 1].tone === tone ? [] : [i]));
  const runs = starts.map((from, n) => ({ text: AUDITS[marks[from].tone], x: (marks[from].x + marks[(starts[n + 1] ?? marks.length) - 1].x) / 2 }));
  return (
    <>
      <path stroke={REST} d={marks.slice(1).map(({ x }) => `M${x - step + 17} 46H${x - 17}`).join("")} />
      {marks.map(({ tone, x }) => (
        <Audit key={x} tone={tone} x={x} />
      ))}
      {[over, under, runs].map((row, i) => (
        <Row key={i} of={row} y={[20, 84, 104][i]} />
      ))}
    </>
  );
}

function Audit({ tone, x }: { tone: Tone; x: number }) {
  if (tone === "done") return <circle cx={x} cy={46} r={18} fill={DONE} />;
  return <circle cx={x} cy={46} r={17} stroke={tone === "lean" ? REAL : RISK} strokeWidth={2} strokeDasharray="4 4" strokeLinecap="butt" />;
}

/** Words of one height, each as near to its place as the others and the edges allow. */
function Row({ of, y }: { of: readonly { readonly text: string; readonly x: number }[]; y: number }) {
  const edge = (x: number) => ({ x, room: 4, weight: 1e6 });
  const places = apart([edge(0), ...of.map(({ text, x }) => ({ x, room: text.length * LETTER + 4, weight: 1 })), edge(WIDTH)]);
  return (
    <>
      {of.map(({ text }, i) => (
        <text key={i} x={places[i + 1]} y={y}>
          {text}
        </text>
      ))}
    </>
  );
}
