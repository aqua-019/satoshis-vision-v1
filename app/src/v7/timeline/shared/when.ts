/** What Journey, Timeline and Quotes say about time: the day that it is, a day in words, the years since, and when FCMP++ starts. */
import * as React from "react";
import type { Fork } from "@/updates/snapshot/updates.json?fork";

const DAY = 864e5;
const today = (): number => Math.floor(Date.now() / DAY) * DAY;
function listen(changed: () => void): () => void {
  let timer = 0;
  const wait = () => { timer = window.setTimeout(() => { changed(); wait(); }, today() + DAY - Date.now() + 50); };
  wait();
  document.addEventListener("visibilitychange", changed);
  return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", changed); };
}

/** The day that it is in UTC, as its first millisecond. The static page does not know it: there it is `null`. */
export const useToday = (): number | null => React.useSyncExternalStore(listen, today, () => null);

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** 31 Oct 2008, or 2014 where only the year is known. */
export function written(day: string): string {
  const [y, m, d] = day.split("-");
  return d ? `${+d} ${MON[+m - 1]} ${y}` : y;
}

/** How many years a day lies back, in full years. */
export function yearsSince(day: string, today: number): number {
  const now = new Date(today).toISOString();
  return +now.slice(0, 4) - +day.slice(0, 4) - (now.slice(5, 10) < day.slice(5, 10) ? 1 : 0);
}

/** When FCMP++ starts, as a part of a sentence: the day, or what the daily check says while there is none. */
export function startOf(fork: Pick<Fork, "set" | "date" | "label"> | null): string {
  if (!fork) return "—";
  if (fork.set && fork.date) return new Date(fork.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return fork.label.slice(0, 1).toLowerCase() + fork.label.slice(1);
}
