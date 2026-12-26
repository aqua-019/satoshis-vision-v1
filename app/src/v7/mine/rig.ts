/**
 * What one computer finds, worked out from the network of today: the only arithmetic of the page.
 * Every result is an average. Takes nothing in, so that verify-mine reads it.
 */

/** Hashes a second in fast mode, with as many threads as RandomX's own table measured each one with. */
export const CPUS = [
  { name: "Intel i9-9900K", rate: 5770 },
  { name: "AMD Ryzen 7 1700", rate: 4100 },
  { name: "Intel i7-8550U", rate: 1700 },
  { name: "Intel i3-3220", rate: 510 },
] as const;
export const SLOWEST = Math.min(...CPUS.map((c) => c.rate));

const n = (x: number, places = 0): string => x.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });

/** How many computers of this speed the network is, to the nearest thousand once that hides nothing. */
export const equals = (network: number, rate: number): string => {
  const many = network / rate;
  return n(many < 1e5 ? Math.max(1, Math.round(many)) : Math.round(many / 1000) * 1000);
};
/** One grain is a thousand of them. */
export const grains = (network: number, rate: number): number => Math.max(1, Math.round(network / rate / 1000));

const YEAR = 31557600, UNITS: readonly [number, string][] = [[YEAR, "years"], [YEAR / 12, "months"], [86400, "days"], [3600, "hours"], [60, "minutes"], [0, "seconds"]];
/** Until it finds a block alone: the difficulty says how many hashes that takes. To a tenth. */
export function wait(difficulty: number, rate: number): string {
  const s = difficulty / rate, [unit, name] = UNITS.find(([u]) => s >= u)!;
  return `${n(s / (unit || 1), 1)} ${name}`;
}

/** XMR in a day: its part of the 720 blocks that the network finds in one. */
export const day = (network: number, rate: number, reward: number): number => (rate / network) * 720 * reward;
export const xmr = (x: number): string => `${x.toLocaleString("en-US", { maximumSignificantDigits: 2 })} XMR`;
export const dollars = (x: number): string => (x < 0.01 ? "less than a cent" : `$${n(x, 2)}`);

/** 6.80 GH/s */
export function speed(network: number): string {
  const [unit, name] = ([[1e12, "TH/s"], [1e9, "GH/s"], [1e6, "MH/s"], [1e3, "kH/s"], [1, "H/s"]] as const).find(([u]) => network >= u) ?? [1, "H/s"];
  return `${n(network / unit, 2)} ${name}`;
}
