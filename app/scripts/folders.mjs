/**
 * The pages in folders, for scripts and gates. src/v7 itself says which are there and ids.ts where each
 * one stands, so no script and no gate has a list of them.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const V7 = join(dirname(dirname(fileURLToPath(import.meta.url))), "src/v7");

/** Every id and its address, as ids.ts has them: one pair on a line. `*` is every address that the site does not know. */
export const ADDRESS = Object.fromEntries([...readFileSync(join(V7, "ids.ts"), "utf8").matchAll(/^ {2}(\w+): "([^"]+)",$/gm)].map((m) => [m[1], m[2]]));

/** The static file of an address. One with a query has none. */
const fileOf = (at) => (at === "*" ? "404.html" : at.includes("?") ? null : at === "/" ? "index.html" : `${at.slice(1)}/index.html`);

/** Those that are there. */
export const FOLDERS = Object.entries(ADDRESS)
  .filter(([id]) => existsSync(join(V7, id, "page.tsx")))
  .map(([id, at]) => ({ id, at, dir: join(V7, id), file: fileOf(at) }));

/** The page in a folder that stands at an address, if there is one. */
export const folderAt = (at) => FOLDERS.find((f) => f.at === at);
