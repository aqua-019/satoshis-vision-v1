/**
 * What the daily facts say of the five protocols and of the fork, as the pages use it. Everything is looked at once more here:
 * what lacks its form is left out, and a page then stands with the words that do not change.
 */
import * as React from "react";
import type { Lock } from "../../jamtis/lock";
import { useCheckedAt, useStanding } from "./standing";

export type Id = "fcmp" | "seraphis" | "jamtis" | "carrot" | "cuprate";
export type Tone = "done" | "lean" | "open";
export interface Figure { readonly id: string; readonly name: string; readonly value: string; readonly note: string; readonly links: readonly string[] }
export interface Part { readonly name: string; readonly length: number; readonly text: string }
export interface Tier { readonly name: string; readonly can: string; readonly cannot: string }
export interface Protocol {
  readonly id: string; readonly state: string; readonly tone: Tone; readonly when: string; readonly line: string; readonly now: string;
  readonly links: readonly string[]; readonly figures: readonly Figure[]; readonly parts: readonly Part[]; readonly tiers: readonly Tier[];
}
export interface Fork { readonly set: boolean; readonly label: string; readonly text: string }

export type Row = Record<string, unknown>;
export const isRow = (v: unknown): v is Row => typeof v === "object" && v !== null && !Array.isArray(v);
export const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
export const toneOf = (v: unknown): Tone => (v === "done" || v === "lean" ? v : "open");
const isLink = (u: unknown): u is string => {
  try { return typeof u === "string" && u.startsWith("https://") && !!new URL(u); } catch { return false; }
};
/** An address out of the facts is a link only when it begins with `https://`. */
export const linksOf = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isLink) : []);
/** The rows of a list that have their form. */
export function rows<T>(v: unknown, one: (r: Row) => T | null): T[] {
  return Array.isArray(v) ? v.flatMap((r) => { const x = isRow(r) ? one(r) : null; return x ? [x] : []; }) : [];
}

const protocol = (r: Row): Protocol | null => (str(r.id) && str(r.state) ? {
  id: str(r.id), state: str(r.state), tone: toneOf(r.tone), when: str(r.when), line: str(r.line), now: str(r.now), links: linksOf(r.links),
  figures: rows(r.figures, (f) => (str(f.id) && str(f.name) && str(f.value) ? { id: str(f.id), name: str(f.name), value: str(f.value), note: str(f.note), links: linksOf(f.links) } : null)),
  parts: rows(r.parts, (p) => (str(p.name) && typeof p.length === "number" && p.length > 0 ? { name: str(p.name), length: Math.round(p.length), text: str(p.text) } : null)),
  tiers: rows(r.tiers, (t) => (str(t.name) && str(t.can) ? { name: str(t.name), can: str(t.can), cannot: str(t.cannot) } : null)),
} : null);

/** The five by their id. One that the facts lack is not there. */
export interface Five { readonly of: Partial<Record<Id, Protocol>>; readonly checkedAt: string }


export function useFork(): { fork: Fork | null; checkedAt: string } {
  const value = useStanding("fork"), checkedAt = useCheckedAt("fork");
  return React.useMemo(() => ({ fork: isRow(value) && str(value.label) ? { set: value.set === true, label: str(value.label), text: str(value.text) } : null, checkedAt }), [value, checkedAt]);
}

/** What stands when `at` was checked and the fork later: a date that was set since then. */
export function useForkAfter(at: string): Fork | null {
  const { fork, checkedAt } = useFork();
  return Date.parse(checkedAt) > Date.parse(at) ? fork : null;
}

/** The five as they stand. Once the fork has a date, that takes the place of "no date set" in what they say of their own time. */
export function useFive(): Five {
  const value = useStanding("protocols"), checkedAt = useCheckedAt("protocols"), { fork, checkedAt: at } = useFork();
  const date = fork?.set && Date.parse(at) >= Date.parse(checkedAt) ? fork.label : "";
  return React.useMemo(() => ({ of: Object.fromEntries(rows(value, protocol).map((p) => [p.id, date ? { ...p, when: p.when.replace(/^no date set(?= · )/i, date) } : p])), checkedAt }), [value, checkedAt, date]);
}

/** A figure of a protocol by its id. */
export const figure = (p: Protocol | undefined, id: string): Figure | undefined => p?.figures.find((f) => f.id === id);

/* Figures are words in the facts ("about 14.1 kB", "247 characters"). A picture needs their number, and null where there is none. */

/** The first number of a text, without its unit. */
export function numberIn(text = ""): number | null {
  const m = /\d[\d,]*(?:\.\d+)?/.exec(text);
  return m ? +m[0].replace(/,/g, "") : null;
}
const UNITS = [["M", 1e6], ["k", 1e3], ["", 1]] as const;
/** "7.6 kB" and "7,600 bytes" are both 7600. */
export function bytesIn(text = ""): number | null {
  const m = /(\d[\d,]*(?:\.\d+)?)\s*([kM]?)(?:B|bytes?)\b/.exec(text);
  return m ? Math.round(+m[1].replace(/,/g, "") * UNITS.find(([u]) => u === m[2])![1]) : null;
}
/** 1533 is "1.5 kB". */
export function bytesOf(n: number): string {
  const [u, by] = UNITS.find(([, by]) => n >= by) ?? UNITS[2];
  return `${by > 1 ? (n / by).toFixed(1) : n} ${u}B`;
}
/** "more than 150 million" is 150,000,000. */
export function manyIn(text = ""): number | null {
  const m = /(\d[\d,]*(?:\.\d+)?)\s*(thousand|million|billion)?/.exec(text);
  return m ? +m[1].replace(/,/g, "") * ({ thousand: 1e3, million: 1e6, billion: 1e9 }[m[2]] ?? 1) : null;
}

/** How the address of Jamtis is divided. All of it is 0 where they do not say it, contradict each other, or no picture can show it. */
export function lockOf(p: Protocol | undefined): Lock {
  const parts = p?.parts ?? [], i = parts.findIndex((q) => /checksum/i.test(q.name)), sum = (k: number) => parts.slice(0, k).reduce((n, q) => n + q.length, 0);
  const from = sum(i), to = sum(i + 1), all = sum(parts.length), shown = numberIn(figure(p, "prefix")?.value) ?? 0;
  return i > 0 && to <= shown && shown <= 40 && shown < all && all <= 400 && all === numberIn(figure(p, "length")?.value) ? { from, to, shown, all } : { from: 0, to: 0, shown: 0, all: 0 };
}

const WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** Small counts as words. */
export const inWords = (n: number): string => WORDS[n] ?? n.toLocaleString("en-US");
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const withCommas = (n: number): string => n.toLocaleString("en-US");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n: number) => String(n).padStart(2, "0");
/** "26 Dec 2026", in UTC, so that the static page and every reader's browser say the same. */
export function dayOf(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(+d) ? "—" : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function dayAndTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(+d) ? "—" : `${dayOf(iso)}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
}
