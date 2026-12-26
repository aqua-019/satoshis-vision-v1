/**
 * Writes globe.ts: whose land each of the 78,000 points of the globe is, taken from the approved mockup
 * without losing a point, in a fifteenth of the bytes.
 *
 *   node src/v7/legality/globe.make.mjs            from app/
 *
 * The mockup's file holds one byte for each point of a Fibonacci lattice: 0 is water, 1 is land without a
 * row of its own, and from 2 on it is the number of a place and one more. Here the globe is cut into
 * bands, each is read from west to east, and only the land is written down: one character for whose it is,
 * and in two more lists how many points of water lie before it and how many points it is long. The cut
 * needs nothing but + - * / and a square root, so that every browser makes the same one.
 */
import { readFileSync, writeFileSync } from "node:fs";

const FROM = new URL("../../../../docs/v7-mockups/pages/src/monero/globe.json", import.meta.url);
const raw = JSON.parse(readFileSync(FROM, "utf8"));
const land = Buffer.from(typeof raw === "string" ? raw : Object.values(raw)[0], "base64");
const CUT = { points: land.length, bands: 96, west: 0.42 };

const char = (n) => String.fromCharCode(n);
/** 0 to 84 in one character from "#" on, and what is more in two behind an "x". */
const number = (n) => (n < 85 ? char(35 + n) : "x" + char(35 + Math.floor(n / 85)) + char(35 + (n % 85)));

/** Band, then from west to east, then the number of the point, all in one number. scene.ts has the same line. */
const order = Float64Array.from(land, (_, i) => {
  const y = 1 - ((i + 0.5) / land.length) * 2, h = 1 - Math.abs(y), b = Math.floor((((Math.sqrt(h) * (12 + h)) / 13) * CUT.bands) / 2);
  return Math.floor(((y > 0 ? b : CUT.bands - 1 - b) + (((i * (3 - Math.sqrt(5))) / 2 + CUT.west) % 1)) * 2 ** 28) * 2 ** 17 + i;
}).sort();

let whose = "", water = "", long = "";
for (let band = 0, i = 0; band < CUT.bands; band++) {
  for (let dry = i; order[i] < (band + 1) * 2 ** 45;) {
    const k = land[order[i] % 2 ** 17], from = i;
    while (order[i] < (band + 1) * 2 ** 45 && land[order[i] % 2 ** 17] === k) i++;
    if (k) { whose += char(47 + k); water += number(from - dry); long += number(i - from); dry = i; }
  }
  whose += " ";
}

writeFileSync(new URL("./globe.ts", import.meta.url), [
  "/** Written by globe.make.mjs, which says how it is to be read. Do not edit it. */",
  `export const CUT = { points: ${CUT.points}, bands: ${CUT.bands}, west: ${CUT.west} };`,
  `export const GLOBE = ${JSON.stringify([whose, water, long].join("~"))};`,
  "",
].join("\n"));
console.log(`globe.ts: ${land.length} points, ${whose.replace(/ /g, "").length} runs of land`);
