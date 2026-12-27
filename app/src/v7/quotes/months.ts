/** The messages by month, and the months without one. Ported from drawSat in docs/v7-mockups/pages/src/learn/31-quotes-page.js. */
import { dotg, lin, txt, type Draw } from "@/stage/draw";
import { MONTHS } from "./facts";

const at = (month: string) => +month.slice(0, 4) * 12 + +month.slice(5, 7) - 1, FIRST = at(MONTHS[0][0]);
/** The months until December 2010 stand wide, each with its messages. All that came after share the rest. page.css has the same numbers. */
const TALK = 27;
const POST = "#FFC98A", EMAIL = "#9FD0FF", OLD = "#F5EFE6";

/** How many months there are, from the first message to today. */
export const monthsOf = (today: number | null): number => Math.max(219, today === null ? 0 : at(new Date(today).toISOString()) - FIRST + 1);

export const drawMonths = (today: number | null): Draw => (c, W, H, css) => {
  if (today === null) return;
  const n = monthsOf(today), base = H - 46, big = Math.min(27, (W * 0.62) / TALK), rest = (W - big * TALK) / (n - TALK), k = Math.max(3, Math.floor(big / 6.2)), g = big / (k + 0.9);
  const X = (i: number) => (i < TALK ? i * big : TALK * big + (i - TALK) * rest), up = Math.min((base - 26) / Math.ceil(146 / k), g * 1.05);
  for (let i = TALK; i < n; i++) dotg(c, X(i) + rest / 2, base + 4, 0.9, "#8A8378", 0.30);
  for (const [month, posts, emails] of MONTHS) {
    const i = at(month) - FIRST, x = X(i), all = posts + emails;
    if (i >= TALK) { dotg(c, x, base - 5, 3.4, OLD, 0.9); continue; }
    for (let j = 0; j < all; j++) {
      const h = Math.abs(Math.sin((i * 911 + j) * 12.9898) * 43758.5453) % 1;
      dotg(c, x + ((j % k) + 0.5) * g + (h - 0.5) * 0.9, base - (Math.floor(j / k) + 0.55) * up, g * 0.36, j < emails ? EMAIL : POST, 0.55 + 0.45 * h);
    }
    if (all >= 100) { const july = i === 21; txt(c, `${all} in ${july ? "July" : "August"}`, july ? x - 8 : x + big + 4, base - (Math.ceil(all / k) - 1.2) * up, css("--mut"), july ? "right" : "left"); }
  }
  lin(c, 0, base + 1, W, base + 1, css("--line"));
  // a month is named where there is room for it
  let free = -10;
  for (const [month, name] of [["2008-10", "Oct 2008"], ["2010-01", "2010"], ["2014-03", "Mar 2014"], ["2020-01", "2020"]]) {
    const x = X(at(month) - FIRST), end = x + name.length * 7.6;
    if (x < free + 10 || end > W - 48) continue;
    txt(c, name, x, H - 20, css("--low"));
    free = end;
  }
  txt(c, "today", W, H - 20, css("--low"), "right");
  dotg(c, 6, 14, 4, POST);
  txt(c, "post on a forum", 16, 18, css("--mut"));
  dotg(c, 150, 14, 4, EMAIL);
  txt(c, "email", 160, 18, css("--mut"));
};
