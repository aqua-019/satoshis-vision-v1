/** How many coins Monero has, from /api/xmr/emission. This page is the only one that asks for it. */
import * as React from "react";
import type { FeedPhase } from "@/data/feed-status";
import { getJSON } from "@/data/http";
import { usePolling } from "@/data/usePolling";

export interface Supply { coins: number | null; phase: FeedPhase }

export function useSupply(): Supply {
  const [supply, put] = React.useState<Supply>({ coins: null, phase: "loading" });
  usePolling("record", async (signal) => {
    const n = (await getJSON<{ current_supply_xmr?: unknown }>("/api/xmr/emission", { signal }))?.current_supply_xmr;
    if (typeof n === "number" && n > 0) { put({ coins: n, phase: "live" }); return true; }
    put(({ coins }) => ({ coins, phase: coins === null ? "error" : "stale" }));
    return false;
  });
  return supply;
}
