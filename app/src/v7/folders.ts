import type * as React from "react";

/** The build finds every folder with a page in it, so that no list has to name one. */
const files = import.meta.glob<{ default: React.ComponentType }>("./*/page.tsx");

/** Address → id, by vite.config.ts out of ids.ts, with the second addresses of vercel.json: only what is there, because every page of the site loads it. */
declare const __V7_AT__: Record<string, string>;
const place = new Map(Object.entries(__V7_AT__));

export const folders: Record<string, () => Promise<{ default: React.ComponentType }>> = Object.fromEntries(
  Object.entries(files).map(([path, load]) => [path.split("/").at(-2)!, load]),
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
  return (place.get(`${path}?p=${p}`) ?? place.get(path)) || null;
}
