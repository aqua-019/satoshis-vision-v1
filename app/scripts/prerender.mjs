// prerender.mjs — v6.0.9. Render every static route to real HTML at build time.
//
// Why this exists: vercel.json rewrites `/((?!api/).*)` to /index.html, so
// before this every URL served the same shell. With JavaScript ON that is
// invisible — the router takes over. With JavaScript OFF it means the entire
// site is one page. Tor Browser at Safest disables JS outright, so the most
// privacy-conscious segment of the audience — on a Monero site — could reach
// the splash and nothing else. The route links added in #141 navigated but
// landed on identical content, which is arguably worse than no links at all.
//
// After this, `dist/education/index.html` is a real file. Vercel's filesystem
// lookup runs BEFORE rewrites, so it wins over the SPA catch-all with no
// vercel.json change needed, and the catch-all still handles everything else
// (deep links, 404s). A link that names a transaction, `/live/mempool/tx/:txid`,
// is rewritten to the mempool page's own file.
//
// D1911 — The prerendered markup goes inside `#root` stamped with
// `data-prerender="<route>"`. `main.tsx` boots exact-match prerendered routes
// with `hydrateRoot`, adopting the server HTML instead of discarding it and
// keeping dehydrated Suspense boundaries visible while lazy page chunks load.
// This reverses the earlier createRoot-only rationale by fixing first-render
// server/client divergences rather than avoiding them. The mempool page is
// hydrated at every address it has, and so is each page with a `?p=` of its own,
// which has a file of its own; any other path without one (404s) and any other
// URL with a query still clears `#root` and mounts via `createRoot`.
//
// Live numbers render as "—" because DataProvider has no data server-side and
// the app never invents figures (the v5.0.14 all-real-data rule). That is the
// honest result: structure, labels and prose, with dashes where live data goes.
//
// Run from app/: `node scripts/prerender.mjs` (wired into `npm run build`).

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
// v6.1.0: the route list moved to scripts/routes.mjs so the sitemap generator
// builds from the same source. Adding a route is one edit, not two.
import { ASKED, FOLDERS, SIMULATORS, fileOf } from "./folders.mjs";
import { R, ROUTES, SITE_ORIGIN, absoluteUrl } from "./routes.mjs";

const appDir = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(appDir, "dist");

const shellPath = join(dist, "index.html");
if (!existsSync(shellPath)) {
  console.error("prerender: dist/index.html not found — run `vite build` first");
  process.exit(1);
}
let shell = readFileSync(shellPath, "utf8");

// The built shell carries the hashed asset links, so every prerendered page
// still boots the same bundle. Only the words in its head and #root's contents differ.
const ROOT_RE = /(<div id="root">)(<\/div>)/;
if (!ROOT_RE.test(shell)) {
  console.error('prerender: could not find an empty <div id="root"></div> in dist/index.html');
  process.exit(1);
}

// Stamp the default theme onto the emitted shell's <html> tag. The Vite
// shell ships `<html lang="en">` with no `data-theme`, and index.html's
// pre-paint script (the thing that normally sets it) only runs once the
// bundle executes — so a cold prerendered load painted unthemed until then,
// and with JS off it never ran at all. Classic is the site's default theme
// (see VisualContext.tsx), so that's what an un-attributed load should show.
// Defensive: if the tag shape ever changes, log and continue with the
// unstamped shell rather than emitting a broken page for every route.
const HTML_TAG_RE = /<html([^>]*)>/;
const htmlTagMatch = HTML_TAG_RE.exec(shell);
if (!htmlTagMatch) {
  console.error('prerender: could not find an <html> tag in dist/index.html — emitting without a data-theme stamp');
} else if (/\sdata-theme=/.test(htmlTagMatch[1])) {
  // Already stamped (e.g. the shell was built with one) — don't double-attribute.
} else {
  shell = shell.replace(HTML_TAG_RE, `<html$1 data-theme="classic">`);
}

// Some pages have a stylesheet of their own: Home, the mempool page, the Updates page, the
// Tree and every page in a folder of src/v7. It comes with the page's script, which is
// too late for the first paint of its static file: that one file links it, after the
// site's own, and no other file does. The address is written as Vite's loader writes
// it, which looks for exactly that before it fetches a script's stylesheet.
const LINK_RE = /<link rel="stylesheet"[^>]*>/g;
const assets = readdirSync(join(dist, "assets"));
const own = {
  [R.HOME]: assets.filter((f) => /^LandingPage-.*\.css$/.test(f)),
  [R.LIVE_MEMPOOL]: assets.filter((f) => /^mm-.*\.css$/.test(f)),
  [R.FUTURE]: assets.filter((f) => /^FuturePage-.*\.css$/.test(f)),
  [R.FUTURE_TREE]: assets.filter((f) => /^TreePage-.*\.css$/.test(f)),
  ...sheetsOfFolders(),
};
const links = shell.match(LINK_RE)?.length ?? 0;
if (links !== 1 || Object.values(own).some((sheets) => sheets.length === 0)) {
  console.error(`prerender: expected one link of the site's own stylesheet and a sheet for each page that has its own, found ${links} and ${JSON.stringify(own)}`);
  process.exit(1);
}
const linked = (sheets = []) =>
  shell.replace(LINK_RE, (link) => [link, ...sheets.map((f) => `<link rel="stylesheet" crossorigin href="/assets/${f}">`)].join("\n    "));

/** The sheets of the pages in folders, by address. Which files are theirs says the graph that this build wrote. What stands below
 *  the picture comes as a script of its own, and its sheets are in the file as well. A simulator has those of the page that shows it, and
 *  then its own. */
function sheetsOfFolders() {
  const { chunks } = JSON.parse(readFileSync(join(appDir, ".perf/bundle-graph.json"), "utf8"));
  const by = Object.fromEntries(chunks.map((c) => [c.fileName, c]));
  /** A script and all that it loads at once. */
  const all = (file, seen = new Set()) => { if (!seen.has(file) && by[file]) { seen.add(file); by[file].imports.forEach((f) => all(f, seen)); } return seen; };
  const cssOf = (files) => [...files].reverse().flatMap((f) => by[f].css.map((c) => c.replace(/^assets\//, "")));
  const site = new Set(cssOf(all(chunks.find((c) => c.isEntry).fileName)));
  const of = (...modules) => [...new Set(modules.flatMap((m) => cssOf(all(chunks.find((c) => c.modules.includes(m))?.fileName))))].filter((f) => !site.has(f));
  return Object.fromEntries([
    ...FOLDERS.map(({ id, at }) => [at, of(`src/v7/${id}/page.tsx`, `src/v7/${id}/sections.tsx`)]),
    ...SIMULATORS.map(({ id, at }) => [at, of("src/v7/sim/page.tsx", `src/v7/${id}/form.tsx`)]),
  ]);
}

// ── The words and the picture of a page ─────────────────────────────────────
// heads.json has them by address: the title, one line for a search result, and the
// picture of a shared link. The shell says Home's words, and each file its own in that
// place. A picture stays in every cache for a year, so its address has a part that
// changes with it.
const HEADS = JSON.parse(readFileSync(join(appDir, "scripts/heads.json"), "utf8"));
const WORDS_RE = /<title>[^<]*<\/title>\s*<meta name="description" content="[^"]*"[^>]*>/;
if (!WORDS_RE.test(shell) || shell.match(/<title|name="description"/g).length !== 2) {
  console.error("prerender: expected one title and, right after it, one description in dist/index.html");
  process.exit(1);
}
/** `/learn/sim` without a `p` takes the words of the page of all simulators, and names its address. */
const WORDS_OF = { [R.LEARN_SIM]: `${R.LEARN}/simulators` };
const NO_PAGE = "No page here · XMR.IRISH";

/** What the head of an address says beside its title. It throws where heads.json or cards/ has nothing for it. */
function tagsOf(at) {
  if (!HEADS[at]) throw new Error("heads.json has no words for it");
  const { title, line, card, alt } = HEADS[at];
  const hash = createHash("sha256").update(readFileSync(join(dist, `cards/${card}.jpg`))).digest("hex").slice(0, 8);
  return {
    description: line,
    "og:title": title,
    "og:description": line,
    "og:type": "website",
    "og:url": absoluteUrl(at),
    "og:site_name": "XMR.IRISH",
    "og:image": `${SITE_ORIGIN}/cards/${card}.jpg?v=${hash}`,
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": alt,
    "twitter:card": "summary_large_image",
  };
}

const ENTITY = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const text = (words) => words.replace(/[&<>"]/g, (c) => ENTITY[c]);

/** The words as they stand in a file, in the place of Home's. */
const headOf = (title, tags) => [
  `<title>${text(title)}</title>`,
  ...(tags["og:url"] ? [`<link rel="canonical" href="${text(tags["og:url"])}" />`] : []),
  ...Object.entries(tags).map(([key, words]) => `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${text(words)}" />`),
].join("\n    ");

// The still is the largest thing in the Tree's first view, and it shows once the stylesheets are there. So the head of its file
// asks for these first, then for the still that fits the reader's window, and then for the fonts. A browser holds six connections
// to a server that speaks HTTP/1.1, and with the file, the still and the fonts on their way the two scripts took what was left in
// one load out of four: the stylesheet began half a second later, and with it the picture.
const STILL_RE = /<source media="([^"]+)" srcSet="([^"]+)"[^>]*><img class="t-still" src="([^"]+)"/;
const FONT_RE = /<link rel="preload" href="\/fonts\//;
const askFor = (href, media) => `<link rel="preload" as="image" type="image/webp" href="${href}" media="${media}" fetchpriority="high" />\n    `;
const withStill = (page, [, media, tall, wide]) => {
  const sheets = page.match(LINK_RE).map((link) => `${link.replace('rel="stylesheet"', 'rel="preload" as="style"')}\n    `);
  return page.replace(FONT_RE, (font) => sheets.join("") + askFor(tall, media) + askFor(wide, `not all and ${media}`) + font);
};

// React's server renderer says of every layout effect that it does nothing there.
// That is so and it is meant: static HTML has nothing to measure. Without those
// lines the log shows what else is said.
const say = console.error;
console.error = (first, ...rest) => {
  if (!String(first).startsWith("Warning: useLayoutEffect does nothing on the server")) say(first, ...rest);
};

// SUSPENDED_RE comes from the SSR entry rather than being re-typed here: the
// two used to be separate literals, and they drifted by exactly one space —
// which is how /simulate shipped an empty #root for an unknown number of
// builds. One pattern, one place, both consumers.
const { render, provideRecord, SUSPENDED_RE, SUB_TAB_ROUTES } = await import(pathToFileURL(join(dist + "-ssr", "entry-ssr.js")).href);

// The Tree's record is a file of its own that no script holds. A broken one stops here and not at a reader.
try {
  provideRecord(readFileSync(join(dist, "tree", "record.json"), "utf8"));
} catch (e) {
  console.error(`❌ tree/${e.message}`);
  process.exit(1);
}

const PRERENDER_TARGETS = [...ROUTES, ...SUB_TAB_ROUTES, ...ASKED];

let failed = 0;
for (const route of PRERENDER_TARGETS) {
  let html, head;
  try {
    const at = WORDS_OF[route] ?? route, tags = tagsOf(at);
    head = headOf(HEADS[at].title, tags);
    html = await render(route);
  } catch (e) {
    console.error(`❌ ${route}: ${e.message}`);
    failed++;
    continue;
  }

  // A page that still shows the Suspense fallback means render() gave up
  // before the lazy chunk resolved. Emitting it would ship "loading…" as the
  // permanent no-JS content, which is worse than the shell — fail loudly.
  if (SUSPENDED_RE.test(html)) {
    console.error(`❌ ${route}: still suspended after render passes`);
    failed++;
    continue;
  }

  let page = linked(own[route]);
  if (route === R.FUTURE_TREE) {
    const still = STILL_RE.exec(html);
    if (!still || !FONT_RE.test(page)) {
      console.error(`❌ ${route}: its still, or the place in the head to ask for it, was not found`);
      failed++;
      continue;
    }
    page = withStill(page, still);
  }
  page = page
    .replace(WORDS_RE, () => head)
    .replace(ROOT_RE, () => `<div id="root" data-prerender="${route}">${html}</div>`);
  const file = join(dist, fileOf(route));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page, "utf8");
  console.log(`  ${route.padEnd(12)} ${(html.length / 1024).toFixed(1).padStart(6)} KB`);
}

// X8: prerender NotFoundPage to dist/404.html so Vercel serves real HTTP 404
// responses for unmatched paths without a SPA catch-all rewrite. Omit
// `data-prerender` so main.tsx always takes the createRoot path (0 hydration
// errors on any unknown URL, including `/404`).
let html404;
try {
  html404 = await render("/__xmr_404_prerender__");
} catch (e) {
  console.error(`❌ 404.html: ${e.message}`);
  failed++;
}
if (html404 !== undefined) {
  if (SUSPENDED_RE.test(html404)) {
    console.error("❌ 404.html: still suspended after render passes");
    failed++;
  } else if (!/data-route-404/.test(html404)) {
    console.error("❌ 404.html: rendered markup is missing data-route-404");
    failed++;
  } else {
    const page404 = linked(own["*"])
      .replace(WORDS_RE, () => headOf(NO_PAGE, { robots: "noindex" }))
      .replace(ROOT_RE, () => `<div id="root">${html404}</div>`);
    writeFileSync(join(dist, "404.html"), page404, "utf8");
    console.log(`  ${"404.html".padEnd(12)} ${(html404.length / 1024).toFixed(1).padStart(6)} KB`);
  }
}

// What routes/heads.ts reads after a move: all the titles, and the tags of each address with `?p=`.
const words = { titles: { ...Object.fromEntries(Object.entries(HEADS).map(([at, { title }]) => [at, title])), ...WORDS_OF, "*": NO_PAGE } };
for (const at of ASKED) {
  try {
    words[at.slice(1).replace("?p=", "/")] = tagsOf(at);
  } catch (e) {
    console.error(`❌ ${at}: ${e.message}`);
    failed++;
  }
}
for (const [name, says] of Object.entries(words)) {
  const file = join(dist, "heads", `${name}.json`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(says), "utf8");
}

if (failed) {
  console.error(`\n❌ prerender: ${failed} route(s) failed`);
  process.exit(1);
}
console.log(`\n✅ prerendered ${PRERENDER_TARGETS.length} routes (${ROUTES.length} primary + ${SUB_TAB_ROUTES.length} sub-tabs + ${ASKED.length} with a ?p=) + 404.html`);

/* ── D1908 · stamp the SHA this dist was built from ───────────────────────
 *
 * Nothing in this harness tied the BYTES being measured to the COMMIT being
 * claimed. Two operators hit that inside one hour, from opposite ends: one
 * rebuilt while serve-dist was serving (the server died mid-chain and every
 * later gate reported ERR_CONNECTION_REFUSED), the other served a dist built
 * ten minutes before the checkout and got four confident RED assertions about
 * a `phase` attribute the bundle predated. Five false results, no defect in
 * any gate, and nothing anywhere noticed the mismatch.
 *
 * It is the precondition rule applied to the harness rather than to an
 * assertion: THE RUN CANNOT SEE ITS OWN SUBJECT. verify-coldboot-live §0
 * compares this against `git rev-parse HEAD` and aborts the chain on drift,
 * which is why it is written here — prerender is the last step that touches
 * dist/, so a stamp written here cannot precede the bytes it describes.
 *
 * Written to .perf/ (gitignored, already the home of bundle-graph.json) and
 * NOT into dist/, so nothing about the build ships to a visitor. On a repo
 * where the SHA is public that is not a secrecy argument — it is that a
 * privacy site should ship exactly what it means to ship and nothing else.
 *
 * A missing git binary yields "unknown" rather than a throw: the gate reports
 * that as unverifiable-and-counted, never as a pass. */
try {
  const { execFileSync } = await import("node:child_process");
  const sha = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: appDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }).trim();
  const perfDir = join(appDir, ".perf");
  mkdirSync(perfDir, { recursive: true });
  writeFileSync(join(perfDir, "build-sha.txt"), sha + "\n", "utf8");
  console.log(`  build stamped ${sha.slice(0, 8)} -> .perf/build-sha.txt`);
} catch {
  const perfDir = join(appDir, ".perf");
  mkdirSync(perfDir, { recursive: true });
  writeFileSync(join(perfDir, "build-sha.txt"), "unknown\n", "utf8");
  console.log("  build stamped unknown (no git) -> .perf/build-sha.txt");
}
