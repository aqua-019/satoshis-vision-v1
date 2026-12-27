import * as React from "react";
import { getJSON } from "@/data/http";
import { usePolling } from "@/data/usePolling";
import { COINS, readCoins } from "./coins";

/** What the site is asked for once: again each minute until it answers, and then no more. */
export function useOnce<T>(address: string, first: T, read: (raw: unknown) => T | null): T {
  const [is, put] = React.useState(first);
  usePolling("record", async (signal) => {
    const got = read(await getJSON(address, { signal }));
    if (got) put(got);
    return !!got;
  }, is === first);
  return is;
}

export const useCoins = () => useOnce("/api/xmr/emission", COINS, readCoins);
