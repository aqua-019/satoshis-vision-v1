/**
 * nav/ia.ts: the one list of the site's pages.
 *
 * Six words, each with its pages in reading order. The row under the header,
 * the map behind "All pages", the door at the end of a page, the foot, the
 * error screen, index.html's fallback and the list on /about/site all read it.
 * A page's name is typed here and nowhere else, and verify-ia holds that.
 *
 * - An address comes from `R` (scripts/routes.mjs), never as a literal.
 * - Gates load this file under bare Node, so it has no `@/` alias.
 * - A simulator is no page of the list. Its names stand in
 *   views/protocol-meta.ts, beside what its own page shows.
 */

import { R } from "../../scripts/routes.mjs";

export interface IaItem {
  /** Names the page's two pictures (public/nav/th-*.webp and nx-*.webp) and its entry in WORDS. */
  id: string;
  l: string;
  p: string;
  /** The page's own colour. No theme changes it. */
  hue: string;
  line: string;
}
export interface IaCol {
  h: string;
  items: readonly IaItem[];
}
export interface IaSection {
  key: string;
  label: string;
  /** The address of the first page: a word leads there. */
  path: string;
  blurb: string;
  cols: readonly IaCol[];
  /** `"footer"`: not one of the five words in the header. Its pages stand in the foot. */
  nav?: "footer";
}

const page = (id: string, l: string, p: string, hue: string, line: string): IaItem => ({ id, l, p, hue, line });

// The marks tell the bundler that nothing but the result counts. `ia.ts?words` then holds the search words alone.
/* @__NO_SIDE_EFFECTS__ */
function section(key: string, label: string, blurb: string, h: string, pages: IaItem[], nav?: "footer"): IaSection {
  const items = pages
    .filter(({ id }) => id !== "tree") // /future/tree has no route yet. Whoever lands second, -55 or -58, takes this line away.
  return { key, label, path: items[0].p, blurb, cols: [{ h, items }], nav };
}

export const IA: readonly IaSection[] = [
  section("live", "Live", "What is happening now", "Live", [
    page("mempool", "Mempool", R.LIVE_MEMPOOL, "#8CFFB8", "Payments that wait, and the blocks they go into"),
    page("network", "Network", R.LIVE_NETWORK, "#7FC4FF", "Blocks, hashrate, fees and nodes"),
    page("markets", "Markets", R.LIVE_MARKETS, "#FFC46B", "The price, and where to get some"),
  ]),
  section("learn", "Learn", "What Monero is, in nine short chapters", "Chapters", [
    page("overview", "Overview", R.MONERO, "#B99BFF", "Monero in one breath"),
    page("origin", "Origin", `${R.MONERO}/origin`, "#6FD8FF", "An iceberg and seven lanterns"),
    page("tech", "Tech", `${R.MONERO}/tech`, "#8CFFB8", "1,533 bytes, one by one"),
    page("legality", "Legality", `${R.MONERO}/legality`, "#FFD25E", "Where it is allowed"),
    page("bitcoin", "Bitcoin", `${R.MONERO}/comparison`, "#FF9A4A", "Two houses at night"),
    page("attacks", "Attacks", `${R.MONERO}/attacks`, "#FFC46B", "A vessel mended with gold"),
    page("thesis7", "Demand", `${R.MONERO}/thesis`, "#C4F0FF", "Seven forces on one core"),
    page("thesis", "Market", R.MARKETS_THESIS, "#FF8A47", "A price that refuses to die"),
    page("bottom", "Bottom line", `${R.MONERO}/bottomline`, "#DCCBFF", "Where the trail ends"),
  ]),
  section("explore", "Explore", "Try it with your own hands", "Explore", [
    page("journey", "Journey", R.LEARN, "#FFC98A", "Ten stones by lantern light"),
    page("timeline", "Timeline", `${R.LEARN}/timeline`, "#7FD9FF", "Eighteen years, one river"),
    page("quotes", "Quotes", `${R.LEARN}/quotes`, "#FFD59A", "Satoshi’s letters"),
    page("simulators", "Simulators", `${R.LEARN}/simulators`, "#B7D7FF", "21 machines you can touch"),
  ]),
  section("updates", "Updates", "What comes next for Monero", "Updates", [
    page("updates", "The upgrade", R.FUTURE, "#B99BFF", "What is known about it, checked every day"),
    page("tree", "The tree", `${R.FUTURE}/tree`, "#8CFFB8", "The whole idea in one picture"),
    page("protocols", "Protocols", R.FUTURE_PROTOCOL, "#C9B6FF", "All five at a glance"),
    page("fcmp", "FCMP++", `${R.FUTURE_PROTOCOL}?p=fcmp`, "#B99BFF", "From a ring to the whole chain"),
    page("jamtis", "Jamtis", `${R.FUTURE_PROTOCOL}?p=jamtis`, "#7CF0B4", "Addresses with separate powers"),
    page("seraphis", "Seraphis", `${R.FUTURE_PROTOCOL}?p=seraphis`, "#FF9A5A", "The design they grew out of"),
    page("carrot", "Carrot", `${R.FUTURE_PROTOCOL}?p=carrot`, "#6FD8FF", "Who can see what"),
    page("cuprate", "Cuprate", `${R.FUTURE_PROTOCOL}?p=cuprate`, "#F0B27A", "A second program for the same rules"),
  ]),
  section("part", "Take part", "Help to carry it", "Take part", [
    page("node", "Node", R.OPERATE_NODE, "#8CFFB8", "Run your own"),
    page("mine", "Mine", R.OPERATE_MINE, "#FFB070", "With the computer you have"),
    page("superstress", "Superstress", R.OPERATE_SUPERSTRESS, "#FF8FA0", "Help to test the upgrade"),
    page("peers", "Peers", R.OPERATE_PEERS, "#FFD9A8", "Projects we vouch for"),
  ]),
  section("about", "About", "This site", "About", [
    page("sources", "Sources", R.ABOUT_SOURCES, "#9FE8FF", "Where every number comes from"),
    page("mission", "Mission", R.ABOUT_SITE, "#7CF2A6", "Nothing here is for sale"),
    page("terms", "Terms", R.ABOUT_TERMS, "#FFCF8F", "The safe is empty"),
  ], "footer"),
];

/** The five words of the header and of the phone's bar. */
export const NAV_IA: readonly IaSection[] = /* @__PURE__ */ IA.filter((s) => s.nav !== "footer");

/** Every page in reading order: the door leads along it. */
export const PAGES: readonly IaItem[] = /* @__PURE__ */ IA.flatMap((s) => s.cols.flatMap((c) => c.items));

/** Home is no page of the line. The mark leads to it, and so does the last door. */
export const HOME = { l: "Home", p: R.HOME, hue: "#FF8C3B", line: "Back to where the line begins" };

const at = (p: string) => PAGES.find((x) => x.p === p);

/**
 * The page at an address. Home and an address that nobody serves have none.
 * A simulator belongs to Simulators and a payment to the Mempool. A tab or a
 * protocol that does not exist shows the first one, as its page does.
 */
export function pageAt(pathname: string, search = ""): IaItem | undefined {
  const path = pathname.replace(/\/+$/, "");
  const parent = path.slice(0, path.lastIndexOf("/"));
  return (
    at(`${path}?p=${new URLSearchParams(search).get("p")}`) ??
    at(path) ??
    at(
      path === R.LEARN_SIM ? `${R.LEARN}/simulators`
      : parent === `${R.LIVE_MEMPOOL}/tx` ? R.LIVE_MEMPOOL
      : parent === R.MONERO || parent === R.LEARN ? parent
      : "",
    )
  );
}

/** The word a page stands under. */
export const wordOf = (x: IaItem | undefined) => IA.find((s) => s.cols.some((c) => c.items.includes(x as IaItem)));

/**
 * What a search finds a page by, beside its name and its line. Only the map
 * reads this, as `ia.ts?words`, a module of its own that comes with the map:
 * the first load of a page must not carry it.
 */
export const WORDS: Readonly<Record<string, string>> = {
  mempool: "explorer pending unconfirmed transaction tx block payment lookup search",
  network: "hashrate difficulty fee pool pools node nodes chain size",
  markets: "price buy sell swap exchange chart volume haveno cost usd",
  overview: "what is monero start beginner xmr coin privacy private supply tail emission",
  origin: "history bytecoin cryptonote founder who made",
  tech: "ring signature stealth address ringct amount how it works private",
  legality: "law legal ban country tax delisted exchange eu mica",
  bitcoin: "btc compare versus difference",
  attacks: "hack bug qubic reorg 51 trace broken safe",
  thesis7: "why thesis reasons pressure cbdc surveillance",
  thesis: "market thesis history all time high cycle",
  bottom: "can it be traced answer summary",
  journey: "story walk tour start",
  timeline: "dates events years when",
  quotes: "satoshi nakamoto said words",
  simulators: "simulator play model decoy dandelion view tag hashrate",
  updates: "fork date when fcmp release news next",
  tree: "curve tree full chain membership",
  protocols: "all protocols overview compare",
  fcmp: "full chain membership proof ring",
  jamtis: "address wallet light",
  seraphis: "transaction protocol old",
  carrot: "address keys quantum outgoing view",
  cuprate: "rust node client",
  node: "run node install monerod pi umbrel sync",
  mine: "mining xmrig p2pool randomx cpu earn",
  superstress: "beta stressnet test network umbrel app",
  peers: "friends links partners projects",
  sources: "data api provenance coingecko release notes changelog",
  mission: "donate support who operator kuno ethos privacy",
  terms: "kyc legal log cookies contact email",
};

// Until the new header stands, the old one reads these two.
export const sectionLandingPath = (s: IaSection): string => s.path;
export const sectionForPath = (pathname: string, includeFooter = false): IaSection | undefined => {
  const s = wordOf(pageAt(pathname));
  return includeFooter || s?.nav !== "footer" ? s : undefined;
};
