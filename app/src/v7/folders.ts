import type * as React from "react";
import { ADDRESS } from "./ids";

/** The build finds every folder with a page in it, so that no list has to name one. */
const files = import.meta.glob<{ default: React.ComponentType }>("./*/page.tsx");
const place = new Map<string, string>(Object.entries(ADDRESS).map(([id, at]) => [at, id]));

export const folders: Record<string, () => Promise<{ default: React.ComponentType }>> = Object.fromEntries(
  Object.entries(files).map(([path, load]) => [path.split("/")[1], load]),
);

/** What a page in a folder is called beside the routes, which are called by their path. */
export const FOLDER = "v7/";

/**
 * The folder that stands at an address, or null where the old page does. `*` is every address that the
 * site does not know. A `?p=` that no page has for its own belongs to the page at the path, which is how
 * the page `sim` gets all of its simulators.
 */
export function folderAt(pathname: string, search = ""): string | null {
  const path = pathname.replace(/(.)\/+$/, "$1"), p = new URLSearchParams(search).get("p");
  const id = place.get(`${path}?p=${p}`) ?? place.get(path);
  return id && id in folders ? id : null;
}
