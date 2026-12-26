/**
 * routes/heads.ts — the tab's title after a move, and what else the head says of the page.
 *
 * The page that a visit begins with has all of it in its own file (scripts/prerender.mjs). This script comes with the first
 * move, or at once where `?p=` stands, because the file there is that of the page above. With it come the titles, once for
 * all pages. The tags of an address with `?p=` come when a reader is there.
 *
 * What the head says is of the page that stands, or it is not there. So after a move the canonical address goes along, since
 * that is the one a phone shares, and the words and the picture of the page before go.
 */

import { SITE_ORIGIN } from "../../scripts/routes.mjs";

type Words = Record<string, string>;

/** What prerender.mjs writes into a head, beside the title. */
const TAGS = "[rel=canonical], [name=description], [name=robots], [name^=twitter], [property^=og]";

const read = (file: string): Promise<Words> => fetch(`/heads/${file}.json`).then((r) => r.json());
const named = (): string => document.querySelector<HTMLLinkElement>("[rel=canonical]")?.href ?? "";

/** The title of each address. One that starts with `/` is the address whose words it takes, and `*` is the 404 page. */
let titles: Words = {};
let asked: Promise<void> | undefined;

/** Says what stands. It does nothing while the heading of the page is still on its way. */
let say = (): void => {};
const watch = new MutationObserver(() => say());

/** Should the titles not come, the next move asks again. */
function ask(): void {
  asked ??= read("titles").then((all) => { titles = all; say(); }, () => { asked = undefined; });
}
ask();

function put(url: string, tags: Words = {}): void {
  document.head.querySelectorAll(TAGS).forEach((tag) => tag.remove());
  if (url) {
    const link = document.createElement("link");
    link.rel = "canonical";
    link.href = url;
    document.head.append(link);
  }
  for (const key in tags) {
    const tag = document.createElement("meta");
    tag.setAttribute(key.startsWith("og:") ? "property" : "name", key);
    tag.content = tags[key];
    document.head.append(tag);
  }
}

/** The page at this address stands. A page that loads a part of itself has its heading later, and the tab waits for that. */
export function follow(path: string, p: string | null): void {
  const own = `${path}?p=${p}`;
  say = () => {
    const heading = document.getElementById("page-title");
    if (!heading?.getClientRects().length) return;
    watch.disconnect();
    // A `p` without words of its own, and a tab that the page above serves, say that page.
    let at = document.querySelector("[data-route-404]")
      ? "*"
      : [own, path, path.slice(0, path.lastIndexOf("/"))].find((a) => a in titles) ?? path;
    if (titles[at]?.startsWith("/")) at = titles[at];
    const url = at === "*" ? "" : SITE_ORIGIN + at;
    const there = named() === url;
    // Until the titles are there, a head that is still as its file has it says the right one, and any other the heading.
    if (at in titles) document.title = titles[at];
    else if (!there || !document.querySelector("[property='og:title']")) document.title = `${heading.textContent} · XMR.IRISH`;
    if (there) return;
    put(url);
    if (at === own) void read(own.slice(1).replace("?p=", "/")).then((tags) => { if (named() === url) put(url, tags); }, () => {});
  };
  watch.observe(document.body, { childList: true, subtree: true });
  ask();
  say();
}
