/** The pages in folders, as the layout shows them. See folders.ts for which one stands where. */
import * as React from "react";
import { useLocation } from "react-router-dom";
import { chunkKeyFor } from "@/design/useViewTransitionNavigate";
import { lazyRoute } from "@/nav/usePrefetch";
import { FOLDER, folders } from "./folders";

const ready: Record<string, React.ComponentType> = {};
const pages = Object.fromEntries(
  Object.entries(folders).map(([id, load]) => [id, lazyRoute(FOLDER + id, () => load().then((m) => { ready[id] = m.default; return m; }))]),
);

/** The id of the page in a folder that stands at the address, or null for an old page. */
export function useFolder(): string | null {
  const { pathname, search } = useLocation(), key = chunkKeyFor(pathname + search);
  return key?.startsWith(FOLDER) ? key.slice(FOLDER.length) : null;
}

/** Give it the id as its key, too. */
export function Folder({ id }: { id: string }) {
  // a page whose script has come already stands at once, with no "loading…" before it
  const [Page] = React.useState(() => ready[id] ?? pages[id]);
  return <div className={`v7 p-${id}`} data-v7-page={id}><Page /></div>;
}
