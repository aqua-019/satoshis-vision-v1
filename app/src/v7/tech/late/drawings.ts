/**
 * Six small drawings, one for each question, 392 wide and 214 high. Ported from
 * docs/v7-mockups/pages/src/monero/31-tech-page.js. Their few words stand in the page.
 */
import { dotg, lin } from "@/stage/draw";
import { mulberry32 as rng } from "@/design/prng";

type C = CanvasRenderingContext2D;
const WIDE = 392, HIGH = 214;
const X = WIDE / 2, Y = HIGH / 2;

/** A dot that shines. */
const lamp = (c: C, x: number, y: number, r: number, colour: string, light: string, blur: number) => {
  c.shadowColor = light; c.shadowBlur = blur; dotg(c, x, y, r, colour); c.shadowBlur = 0;
};

const DRAWINGS: readonly ((c: C, r: () => number) => void)[] = [
  // sixteen in a ring, and one signature
  (c) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283 - 1.57, x = Math.cos(a) * 78, y = Math.sin(a) * 78;
      lamp(c, X + x, Y + y, 8.5, "#CDB8FF", "#B99BFF", 16);
      for (let j = 1; j < 14; j++) dotg(c, X + (x * j) / 14, Y + (y * j) / 14, 1.1, "#B99BFF", 0.45);
    }
    lamp(c, X, Y, 12, "#fff", "#fff", 20);
  },
  // from one reader to seven doors
  (c) => {
    dotg(c, 58, Y, 11, "#6FE8C4");
    for (let k = 0; k < 7; k++) {
      const y = 22 + (k * (HIGH - 44)) / 6;
      for (let j = 0; j < 40; j++) { const f = j / 39; dotg(c, 72 + f * (WIDE - 130), Y + (y - Y) * (3 * f * f - 2 * f * f * f), 1.15, "#6FE8C4", 0.2 + 0.5 * (1 - Math.abs(f - 0.5) * 2)); }
      c.strokeStyle = "#6FE8C4"; c.globalAlpha = 1; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(WIDE - 48, y + 9); c.lineTo(WIDE - 48, y - 3); c.arc(WIDE - 41, y - 3, 7, 3.1416, 0); c.lineTo(WIDE - 34, y + 9); c.closePath(); c.stroke();
    }
  },
  // a pair of scales that is even
  (c, r) => {
    const y = 74, line = (x0: number, y0: number, x1: number, y1: number, a: number) => lin(c, x0, y0, x1, y1, `rgba(255,196,107,${a})`);
    line(X, y - 24, X, HIGH - 26, 0.6);
    line(X - 118, y, X + 118, y, 1);
    for (const [at, one] of [[X - 118, true], [X + 118, false]] as const) {
      line(at, y, at - 36, y + 62, 0.5);
      line(at, y, at + 36, y + 62, 0.5);
      for (const [dx, R] of one ? [[0, 25]] : [[-25, 17], [0, 13], [25, 5]]) for (let j = 0; j < R * R * 0.9; j++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * R;
        dotg(c, at + dx + Math.cos(a) * q, y + 62 - R + Math.sin(a) * q, 1.2, "#FFC46B", 0.3 + 0.7 * r());
      }
      line(at - 40, y + 63, at + 40, y + 63, 1);
    }
  },
  // a stem, and where it opens; its head is a little flatter than in the mockup, where the frame cut it
  (c, r) => {
    let x = 30, y = HIGH - 34;
    const stem = [[x, y]];
    for (let i = 0; i < 5; i++) { x += 30; y += -18 + (r() - 0.5) * 22; stem.push([x, y]); }
    for (let i = 1; i < stem.length; i++) for (let j = 0; j < 12; j++) dotg(c, stem[i - 1][0] + ((stem[i][0] - stem[i - 1][0]) * j) / 12, stem[i - 1][1] + ((stem[i][1] - stem[i - 1][1]) * j) / 12, 1.3, "#8CFFB8", 0.8);
    for (const p of stem) dotg(c, p[0], p[1], 5, "#8CFFB8");
    for (let i = 0; i < 120; i++) {
      const t = ((i + 0.5) / 120) * 6.283, R = 58 + 34 * r();
      for (let j = 0; j < 9; j++) dotg(c, x + 34 + ((Math.cos(t) * R * j) / 9) * 1.15, y + 10 + ((Math.sin(t) * R * j) / 9) * 0.82, 0.8, "#8CFFB8", 0.22);
      dotg(c, x + 34 + Math.cos(t) * R * 1.15, y + 10 + Math.sin(t) * R * 0.82, 2.1, "#D3FFE6", 0.5 + 0.5 * r());
    }
  },
  // one of 256
  (c) => {
    for (let i = 0; i < 256; i++) {
      const x = X - 165 + (i % 32) * 10.7, y = Y - 39 + Math.floor(i / 32) * 11.4;
      if (i === 141) lamp(c, x, y, 5.4, "#fff", "#6FD8FF", 18);
      else dotg(c, x, y, 2.9, "#2f6f8c", 0.75);
    }
  },
  // everything there is
  (c, r) => {
    for (let i = 0; i < 4200; i++) {
      const a = r() * 6.283, q = Math.pow(r(), 0.6);
      dotg(c, X + Math.cos(a) * q * (X - 14), Y + Math.sin(a) * q * (Y - 10), 0.7 + r() * 0.9, r() < 0.06 ? "#D3FFE6" : "#3fbf7d", 0.25 + 0.7 * r());
    }
  },
];

export function draw(i: number, c: C, w: number): void {
  c.scale(w / WIDE, w / WIDE);
  DRAWINGS[i](c, rng(20 + i));
}
