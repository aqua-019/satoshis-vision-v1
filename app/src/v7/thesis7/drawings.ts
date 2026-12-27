/**
 * The seven drawings of the list, in the mockup's space of 700 by 196: docs/v7-mockups/pages/src/monero/71-seven-page.js.
 * Its words stand on the page and not on the canvas, where nobody can search or read them out.
 */
import { dotg, lin } from "@/stage/draw";
import { FACTS, RINGS, date, days } from "./facts";

type C = CanvasRenderingContext2D;

export const W = 700, H = 196;

export interface Word { x: number; y: number; big: string; small?: string }
interface Drawing {
  /** What it shows, for who cannot see it. */
  alt: string;
  words?: readonly Word[];
  draw: (c: C, r: () => number, today: number) => void;
}

const WHEN = [
  { ...FACTS.collect, name: "EU, DAC8" },
  { ...FACTS.form, name: "USA, 1099-DA" },
  { ...FACTS.inForce, name: "USA, GENIUS" },
  { ...FACTS.accounts, name: "EU, accounts" },
].map((f, i) => ({ ...f, x: 46 + (i * (W - 120)) / 3 }));
const PRISON = [FACTS.five, FACTS.four].map((f, k) => ({ n: days(f), y: k * 98 + 8 }));
const RING = RINGS.map(([n], k) => ({ n, x: 42 + k * 70 }));
const nf = (n: number) => n.toLocaleString("en-US");

/** `n` grains in rows of `row`, the first `lit` of them lit. */
const count = (c: C, n: number, lit: number, row: number, at: (i: number, k: number) => [number, number], on: [string, number], off: [string, number], glow: number) => {
  for (let j = 0; j < n; j++) {
    const is = j < lit, [col, size] = is ? on : off;
    c.shadowBlur = is ? glow : 0;
    dotg(c, ...at(j % row, Math.floor(j / row)), size, col);
  }
  c.shadowBlur = 0;
};

export const DRAWINGS: readonly Drawing[] = [
  {
    alt: "Four dates on a line. What is there already is lit.",
    words: WHEN.map(({ x, day, name }) => ({ x, y: 146, big: date(day.slice(0, 7), "short"), small: name })),
    draw(c, r, today) {
      lin(c, 20, 96, W - 20, 96, "rgba(255,196,107,.45)");
      for (const { x, day } of WHEN) for (let j = 0; j < 90; j++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * 22;
        dotg(c, x + Math.cos(a) * q, 96 + Math.sin(a) * q, 1.8, "#FFC46B", Date.parse(day) <= today ? 0.4 + 0.6 * r() : 0.1 + 0.12 * r());
      }
    },
  },
  {
    alt: "Two blocks of grains, one for each sentence.",
    words: PRISON.map(({ n, y }) => ({ x: W - 6, y: y + 24, big: `${nf(n)} days` })),
    draw(c, r) { for (const { n, y } of PRISON) for (let j = 0; j < n; j++) dotg(c, 8 + (j % 80) * 6.7, y + Math.floor(j / 80) * 3.9, 1.4, "#FF6B7F", 0.35 + 0.6 * r()); },
  },
  {
    alt: `${nf(FACTS.cameras.n / 100)} grains, and the beam of a camera from every seventh.`,
    draw(c, r) {
      for (let j = 0; j < FACTS.cameras.n / 100; j++) {
        const x = 10 + (j % 64) * 10.6, y = 14 + Math.floor(j / 64) * 14.4;
        dotg(c, x, y, 2.9, "#7FC4FF", 0.35 + 0.65 * r());
        if (j % 7 === 0) { c.globalAlpha = 0.16; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 15, y + 17); c.lineTo(x + 4, y + 21); c.fill(); }
      }
    },
  },
  {
    alt: `${nf(FACTS.papers.n / 100)} small papers that fly apart.`,
    draw(c, r) {
      for (let j = 0; j < FACTS.papers.n / 100; j++) {
        const f = r() ** 0.6, x = 30 + f * (W - 50) + (r() - 0.5) * 30, y = H / 2 + (r() - 0.5) * (24 + f * 150);
        c.globalAlpha = (1 - f) * 0.7 + 0.18; c.fillStyle = "#6FE8C4";
        c.save(); c.translate(x, y); c.rotate((r() - 0.5) * f * 4); c.fillRect(-4, -2.7, 8, 5.4); c.restore();
      }
    },
  },
  {
    alt: `A hundred grains, ${FACTS.markets.n} of them lit.`,
    draw(c) { c.shadowColor = "#B99BFF"; count(c, 100, FACTS.markets.n, 20, (i, k) => [22 + i * 32, 28 + k * 32], ["#CDB8FF", 8], ["#3b3348", 6], 13); },
  },
  {
    alt: `${FACTS.illegal.n} grains, ${FACTS.sanctions.n} of them lit.`,
    draw(c) { c.shadowColor = "#FF9A4A"; count(c, FACTS.illegal.n, FACTS.sanctions.n, 28, (i, k) => [14 + i * 23.6, 26 + k * 26], ["#FFB070", 6.6], ["#5a4636", 5.4], 9); },
  },
  {
    alt: "Five rings, each with more dots than the one before, and beside them a crowd that nobody could count.",
    words: RING.map(({ n, x }) => ({ x, y: H / 2, big: String(n) })),
    draw(c, r) {
      for (const { n, x } of RING) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 - 1.57; dotg(c, x + Math.cos(a) * 24, H / 2 + Math.sin(a) * 24, 3.6, "#8CFFB8"); }
      for (let j = 0; j < 2600; j++) {
        const a = r() * 6.283, q = Math.sqrt(r()), x = W - 140 + Math.cos(a) * q * 128, y = H / 2 + Math.sin(a) * q * 86, size = 0.8 + r();
        dotg(c, x, y, size, r() < 0.07 ? "#DFFFEA" : "#3fbf7d", 0.3 + 0.65 * r());
      }
    },
  },
];
