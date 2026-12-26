/** What stands over the picture, and how the facts divide an address. */
import { bytesIn, capital, figure, inWords, numberIn, type Five, type Part, type Protocol } from "../protocols/today";
import type { Words } from "../protocols/kit";
import type { Lock } from "./lock";

/** A sentence begins with a capital, but not with the letters that an address begins with. */
const opens = (text: string) => (/^xmr\b/.test(text) ? text : capital(text));

export const characters = (n: number): string => `${n} character${n === 1 ? "" : "s"}`;

/** How the address of the facts is divided. All of it is 0 where they do not say it, contradict each other, or no picture can show it. */
export function lockOf(p: Protocol | undefined): Lock {
  const parts = p?.parts ?? [], i = parts.findIndex((q) => /checksum/i.test(q.name)), sum = (k: number) => parts.slice(0, k).reduce((n, q) => n + q.length, 0);
  const from = sum(i), to = sum(i + 1), all = sum(parts.length), shown = numberIn(figure(p, "prefix")?.value) ?? 0;
  return i > 0 && to <= shown && shown <= 40 && shown < all && all <= 400 && all === numberIn(figure(p, "length")?.value) ? { from, to, shown, all } : { from: 0, to: 0, shown: 0, all: 0 };
}

/**
 * The parts of the address in their order. The facts give the last one as a whole: three keys and the tag, in this order by
 * the draft. Eight bytes are eleven letters. Only where that comes out even is the last part shown in these four.
 */
export function partsOf(p: Protocol): readonly Part[] {
  const keys = figure(p, "keys"), tag = figure(p, "tag"), each = bytesIn(keys?.note) ?? 0, own = bytesIn(tag?.value) ?? 0, last = p.parts[p.parts.length - 1], letters = (bytes: number) => (bytes * 11) / 8;
  if (!last || !each || !own || numberIn(keys?.value) !== 3 || letters(3 * each + own) !== last.length) return p.parts;
  const key = (name: string, text: string): Part => ({ name, length: letters(each), text: `${each} bytes, ${text}` }), pay = key("Exchange key", "for the shared secret of a payment");
  return [...p.parts.slice(0, -1), key("Spend key", "a new one for each address"), pay, pay, { name: capital(tag!.name), length: letters(own), text: [tag!.value, tag!.note].filter(Boolean).join(", ") }];
}

export function words(five: Five): Words {
  const p = five.of.jamtis, l = lockOf(p), n = numberIn(figure(p, "prefix")?.value), length = figure(p, "length")?.value, keys = numberIn(figure(p, "keys")?.value);
  const head = p?.parts[0], check = p?.parts.find((q) => /checksum/i.test(q.name)), more = l.shown - l.to;
  return {
    title: <>An address you can <em>check at a glance.</em></>,
    lede: length && n ? <>{length}, and you compare the first {n}. Change one anywhere in the address and they change with it.</> : <>You compare how it begins. Change one character anywhere in the address, and its beginning changes too.</>,
    pins: [
      ["rest", <><span className="m">The other{l.shown ? ` ${l.all - l.shown}` : " characters"}</span><b>{keys ? `${capital(inWords(keys))} key${keys === 1 ? "" : "s"} and a tag` : "Keys and a tag"}</b><p>Nobody has to read them. The checksum is worked out from them.</p></>],
      ...(l.shown && head ? [["head", <><span className="m">{head.name}</span><b>{characters(head.length)}</b><p>{head.text ? `${opens(head.text)}. ` : ""}They never change.</p></>] as const] : []),
      ["check", <><span className="m">Checksum</span><b>{check ? characters(check.length) : "Right at the front"}</b><p>{check?.text ? capital(check.text) : "A hash of everything else in the address"}.</p></>],
      ...(more > 0 ? [["first", <><span className="m">First of the rest</span><b>{characters(more)}</b><p>{l.shown % 5 ? "They are compared too." : "They fill the last group of five."}</p></>] as const] : []),
    ],
  };
}
