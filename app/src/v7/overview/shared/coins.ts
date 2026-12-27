/**
 * All coins so far, as /api/xmr/emission has them. It is asked once: from there on the tip says how many
 * blocks have come since, and each of them makes the same. While it gives no answer it is asked again
 * every half minute, as long as the page stands.
 */
import * as React from "react";
import type { FeedPhase } from "@/data/feed-status";
import { getJSON } from "@/data/http";

export interface Coins { phase: FeedPhase; height: number; supply: number; reward: number }

const AGAIN_MS = 30_000;
const NONE: Coins = Object.freeze({ phase: "loading", height: 0, supply: 0, reward: 0 });
const heard = new Set<() => void>();
let now = NONE, timer = 0, busy = false;

const good = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;

async function ask(): Promise<void> {
  if (busy || now.phase === "live") return;
  busy = true;
  const { current_height: height, current_supply_xmr: supply, block_reward_current: reward } = (await getJSON<Record<string, unknown>>("/api/xmr/emission")) ?? {};
  busy = false;
  const phase = good(height) && good(supply) && good(reward) ? "live" : "error";
  now = phase === "live" ? { phase, height, supply, reward } as Coins : { ...NONE, phase };
  if (phase === "error" && heard.size) timer = window.setTimeout(ask, AGAIN_MS);
  heard.forEach((f) => f());
}

function subscribe(f: () => void): () => void {
  heard.add(f);
  clearTimeout(timer);
  void ask();
  return () => { heard.delete(f); if (!heard.size) clearTimeout(timer); };
}

export const useCoins = (): Coins => React.useSyncExternalStore(subscribe, () => now, () => NONE);

/** The coins go on with the tip. So where the tip has fallen silent, or never came, they stand still, and the page says so. */
export const aged = (coins: Coins, tip: FeedPhase): FeedPhase => (coins.phase === "live" && (tip === "stale" || tip === "error") ? "stale" : coins.phase);
