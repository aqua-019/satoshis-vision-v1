/** How this page writes its figures. A figure that nobody gave is an em-dash, and never a nought. */
export const DASH = "—";

const thousands = (n: string): string => n.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** `66,827,483` */
export const nf = (n: number): string => thousands(String(Math.round(n)));
/** `$488.76`, `$1,208.90` */
export const dollars = (usd: number): string => `$${thousands(usd.toFixed(2))}`;
/** `1 payment`, `8 payments`, `— payments` */
export const many = (n: number | null, one: string): string => `${n === null ? DASH : nf(n)} ${one}${n === 1 ? "" : "s"}`;
/** One place behind the point, or none where it would be a nought. */
const one = (n: number): string => n.toFixed(1).replace(/\.0$/, "");

/** `812.7 G`, `1.02 T` */
export const si = (n: number): string => (n >= 1e12 ? `${(n / 1e12).toFixed(2)} T` : n >= 1e9 ? `${(n / 1e9).toFixed(1)} G` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} M` : `${(n / 1e3).toFixed(1)} k`);
/** `6.77 GH/s` */
export const rate = (n: number): string => (n >= 1e12 ? `${(n / 1e12).toFixed(2)} TH/s` : n >= 1e9 ? `${(n / 1e9).toFixed(2)} GH/s` : `${(n / 1e6).toFixed(2)} MH/s`);
/** `816 billion`, `497,692` */
export const spoken = (n: number): string => (n >= 1e12 ? `${(n / 1e12).toFixed(2)} trillion` : n >= 1e9 ? `${nf(n / 1e9)} billion` : n >= 1e6 ? `${nf(n / 1e6)} million` : nf(n));

/** `74.1 kB`, `1.2 MB`, `311.4 GB` */
export const size = (b: number): string => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${(b / 1e3).toFixed(1)} kB`);
/** The same for a limit, which is mostly a round one: `300 kB` */
export const limit = (b: number): string => (b >= 1e6 ? `${one(b / 1e6)} MB` : `${one(b / 1e3)} kB`);

/** `15 min 34 s` */
export const long = (s: number): string => { const r = Math.round(s); return r < 60 ? `${r} s` : `${Math.floor(r / 60)} min ${r % 60} s`; };

/** A piconero a byte in the unit that the fee levels are written in: `20`, `4,000`, `19.9` */
export const nano = (pico: number): string => { const n = pico / 1000; return n >= 100 ? nf(n) : one(n); };
/** What so many dollars are in words: `About 1.9 cents`, `About $1.20` */
export const cents = (usd: number): string => (usd >= 0.995 ? `About ${dollars(usd)}` : usd >= 0.0005 ? ((c) => `About ${c} cent${c === "1" ? "" : "s"}`)(one(usd * 100)) : "Less than 0.1 cents");
/** A piece of a coin without the noughts at its end: `0.0000465` */
export const coin = (xmr: number): string => (xmr >= 0.001 ? xmr.toFixed(4) : xmr.toFixed(7));

/** `07f8849e58c5…dd700c9` */
export const cut = (hex: string, head: number, tail: number): string => (hex.length > head + tail ? `${hex.slice(0, head)}…${hex.slice(-tail)}` : hex);
