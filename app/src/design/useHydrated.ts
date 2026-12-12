/**
 * design/useHydrated.ts — D1911 shared hydration guard.
 *
 * Returns `false` during SSR (`renderToString`) and on the client's initial
 * hydration render, then flips to `true` inside a post-hydration effect wrapped
 * in `React.startTransition` so dehydrated `<Suspense>` boundaries never suffer
 * a React #421 forced client-render bailout.
 */

import * as React from "react";

export function useHydrated(): boolean {
  const [hydrated, setHydrated] = React.useState(false);
  React.useEffect(() => {
    React.startTransition(() => setHydrated(true));
  }, []);
  return hydrated;
}
