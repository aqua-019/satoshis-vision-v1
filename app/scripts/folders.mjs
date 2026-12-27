/**
 * The pages in folders, for scripts and gates. src/v7 itself says which are there and ids.ts where each
 * one stands, so no script and no gate has a list of them.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const V7 = join(dirname(dirname(fileURLToPath(import.meta.url))), "src/v7");

/** Every id and its address, as ids.ts has them: one pair on a line. `*` is every address that the site does not know. */
export const ADDRESS = Object.fromEntries([...readFileSync(join(V7, "ids.ts"), "utf8").matchAll(/^ {2}(\w+): "([^"]+)",$/gm)].map((m) => [m[1], m[2]]));

/** The other addresses of a page, by its own: vercel.json hands out the page's static file there, too (/monero/overview, /learn/journey). */
const ALSO = {};
for (const { source, destination } of JSON.parse(readFileSync(join(V7, "../../../vercel.json"), "utf8")).rewrites)
  if (destination.endsWith("/index.html") && !/[:(*]/.test(source)) (ALSO[destination.slice(0, -"/index.html".length)] ??= []).push(source);

/** The addresses with a `?p=` of their own: those that heads.json has words for. */
export const ASKED = Object.keys(JSON.parse(readFileSync(join(V7, "../../scripts/heads.json"), "utf8"))).filter((at) => at.includes("?p="));
const PATHS = new Set(ASKED.map((at) => at.split("?")[0]));

/**
 * The static file of an address, in dist/. Vercel hands out a file at its own path before it looks at `rewrites`, and
 * only these can look at a query. So a page with a `?p=`, and the page at the path without one, have their files in a
 * folder that no page of the site is in, and vercel.json leads to each. verify-redirects holds the two to each other.
 */
export const fileOf = (at) => {
  const [path, p] = at.split("?p=");
  return at === "*" ? "404.html" : at === "/" ? "index.html" : !PATHS.has(path) ? `${at.slice(1)}/index.html` : `by-p${path}${p ? `/${p}` : ""}.html`;
};

/** Every static page of a build: the address that it says it is of, and where it lies. The 404 page is of none. */
export const staticPages = (dist) => readdirSync(dist, { recursive: true }).map(String).filter((f) => f.endsWith(".html") && f !== "404.html").sort()
  .map((file) => ({ at: /<div id="root" data-prerender="([^"]*)"/.exec(readFileSync(join(dist, file), "utf8"))?.[1] ?? "", file }));

/** Those that are there. */
export const FOLDERS = Object.entries(ADDRESS)
  .filter(([id]) => existsSync(join(V7, id, "page.tsx")))
  .map(([id, at]) => ({ id, at, also: ALSO[at] ?? [], dir: join(V7, id), file: fileOf(at) }));

/** The simulators in folders, src/v7/sim/<p>/form.tsx. The page of the folder `sim` finds them, too, and shows the one that ?p= names. */
export const SIMULATORS = FOLDERS.filter((f) => f.id === "sim").flatMap(({ dir, at }) => readdirSync(dir).filter((p) => existsSync(join(dir, p, "form.tsx")))
  .map((p) => ({ id: `sim/${p}`, p, at: `${at}?p=${p}`, dir: join(dir, p), file: fileOf(`${at}?p=${p}`) })));

/** Does this simulator still run as it was, because it has no folder yet? A shared gate holds only those: verify-p-sim holds the others. */
export const oldSim = (p) => !SIMULATORS.some((s) => s.p === p);

/**
 * What the router has to know, address → id. An address with a query whose folder is not there yet is in
 * it, too, with no id: its old page stands, and the folder at the path must not take it.
 */
export const PLACES = Object.fromEntries([
  ...Object.entries(ADDRESS)
    .map(([id, at]) => [at, FOLDERS.some((f) => f.id === id) ? id : ""])
    .filter(([at, id]) => id || FOLDERS.some((f) => at.startsWith(`${f.at}?`))),
  ...FOLDERS.flatMap((f) => f.also.map((at) => [at, f.id])),
]);

/** The page in a folder that stands at an address, if there is one. */
export const folderAt = (at) => FOLDERS.find((f) => f.at === at || f.also.includes(at));

/**
 * Does the old page still stand at an address? What a shared gate asks of the content of an old page, it
 * asks only then. Where a folder has taken its place, the report names what was left out (`what`), and what
 * of it still applies is asked by that page's own gate, verify-p-<name>.mjs. The last handoff of V7 takes
 * the old pages away, and these questions with them.
 */
export const oldPage = (at, what, R) => {
  const f = folderAt(at);
  if (f) (R?.skip ?? ((label, why) => console.log(`  ⏭  ${label} — SKIPPED: ${why}`)))(what, `src/v7/${f.id} stands at ${at} now`);
  return !f;
};
