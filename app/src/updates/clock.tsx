/**
 * updates/clock.tsx — the page's one clock. The static page has none: it says when the facts were checked. How long ago that
 * was, and whether it is late, is worked out in the browser.
 */

import * as React from "react";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";

const EVERY_MS = 20_000;

const Now = React.createContext<number | null>(null);

/** The time, or null until the browser has taken the page over. */
export const useNow = () => React.useContext(Now);

export function Clock({ children }: { children: React.ReactNode }) {
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    const read = () => {
      if (isPageActive()) React.startTransition(() => setNow(Date.now()));
    };
    read();
    const timer = setInterval(read, EVERY_MS);
    const off = onPageActiveChange(read);
    return () => {
      clearInterval(timer);
      off();
    };
  }, []);
  return <Now.Provider value={now}>{children}</Now.Provider>;
}
