/**
 * routes/heads.ts — the tab's title after a move, and what else the head says of the page.
 *
 * The page that a visit begins with has all of it in its own file (scripts/prerender.mjs), but for an address with `?p=`,
 * because the file there is that of the page above. This script comes when the reader leaves that page, or at once where the
 * address has a search (SiteLayout.tsx). It asks for the titles, once for all pages, when the reader moves on or a `p` is
 * there, and for the tags of an address with `?p=` when a reader is there.
 *
 * What the head says is of the page that stands, or it is not there. So after a move the canonical address goes along, since
 * that is the one a phone shares, and the words and the picture of the page before go.
 */

import { SITE_ORIGIN } from "../../scripts/routes.mjs";

type Words = Record<string, string>;

/** What prerender.mjs writes into a head, beside the title. */
const TAGS = "[rel=canonical], [name=description], [name=robots], [name^=twitter], [property^=og]";

const read = (file: string): Promise<Words> => fetch(`/heads/${file}.json`).then((r) => r.json());
const canonical = (): string => document.querySelector<HTMLLinkElement>("[rel=canonical]")?.href ?? "";

/** The title of each address. One that starts with `/` is the address whose words it takes, and `*` is the 404 page. */
let titles: Words | undefined;
let asked: Promise<void> | undefined;

/** Has the head say what it has to of the page that stood last. Returns whether that has a title. */
let say = (): boolean => false;

/** Should the titles not come, the next move asks again. */
function ask(): void {
  asked ??= read("titles").then((all) => { titles = all; }, () => { asked = undefined; }).then(() => void say());
}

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

/** The page at this address stands, or stood last. Returns whether the tab has its title now. */
export default function follow(page?: { pathname: string; search: string }): boolean {
  // A first page that was left before it had a heading.
  if (!page) { ask(); return false; }
  const { pathname: path, search } = page, p = new URLSearchParams(search).get("p");
  const own = `${path}?p=${p}`;
  const lost = document.querySelector("[data-route-404]");
  say = () => {
    const all = titles ?? {};
    // A `p` without words of its own, and a tab that the page above serves, say that page.
    let at = lost ? "*" : [own, path, path.slice(0, path.lastIndexOf("/"))].find((a) => a in all) ?? path;
    if (all[at]?.startsWith("/")) at = all[at];
    if (at in all) document.title = all[at];
    const url = at === "*" ? "" : SITE_ORIGIN + at;
    if (canonical() !== url) {
      put(url);
      if (at === own) void read(own.slice(1).replace("?p=", "/")).then((tags) => { if (canonical() === url) put(url, tags); }, () => {});
    }
    return at in all;
  };
  // All is right as it is as long as the page of the file stands, without a `p`, and the tab still has the title of the file.
  const file = document.querySelector<HTMLMetaElement>("[property='og:title']")?.content;
  if (p || location.pathname !== path || canonical() !== SITE_ORIGIN + path || document.title !== file) ask();
  return !!titles && say();
}
