/**
 * Random numbers with a seed, as the mockups have them: the same seed gives the same numbers. The order
 * in which they are drawn is part of a picture and of a cast, so one call more or less changes all that
 * comes after it.
 */
export { rng } from "@/stage/geo";

/** For what a simulator throws or works out. A scene builds its points with `rng`. */
export const lcg = (s: number) => (): number => {
  s = (s * 1664525 + 1013904223) % 4294967296;
  return s / 4294967296;
};
