import type { Fork } from "@/updates/snapshot/updates.json?fork";

/** When FCMP++ starts, as a part of a sentence: the day, or what the daily check says while there is none. */
export function startOf(fork: Pick<Fork, "set" | "date" | "label"> | null): string {
  if (!fork) return "—";
  if (fork.set && fork.date) return new Date(fork.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return fork.label.slice(0, 1).toLowerCase() + fork.label.slice(1);
}
