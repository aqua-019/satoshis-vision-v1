/**
 * What this page says has happened, each with its day and the place where anyone can read it.
 * `22` is counted in the last tree before the application joined the pages:
 * git ls-tree --name-only 363d111 | grep -c '\.html$'
 */
const REPO = "https://github.com/aqua-019/satoshis-vision-v1";

export interface Generation { no: number; says: string; day?: string; href?: string }

export const GENERATIONS: Generation[] = [
  { no: 4, says: "22 pages, written by hand.", day: "2 May 2026", href: `${REPO}/tree/363d11198a1291ce7d66e9e7b1e18b5b01db6b18` },
  { no: 5, says: "Every made-up number is thrown out. A figure is real, or it is a dash.", day: "16 June 2026", href: `${REPO}/pull/111` },
  { no: 6, says: "One application, and still every page readable without JavaScript.", day: "31 July 2026", href: `${REPO}/pull/146` },
  { no: 7, says: "You can walk through it." },
];

/** The test that counts the requests, and writes requests.json. */
export const COUNTED_BY = `${REPO}/blob/main/app/verify-origins.mjs`;
