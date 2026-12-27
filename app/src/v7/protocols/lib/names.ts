/**
 * What a link to a source is called: by what its address says, because two that stand side by side have to be told apart, most
 * of all by ear. An address that says nothing of the kind gives its site.
 */
import { MONTHS } from "./dates.ts";

/** The address without `https://www.`, and the name that it gives. */
const SAYS: readonly (readonly [address: RegExp, name: string])[] = [
  [/^.+\/(?:issues|pull|merge_requests)\/(\d+).*/, "#$1"],
  [/^github\.com\/.+\/releases\/tag\/([^/]+).*/, "$1"],
  [/^github\.com\/.+\/commit\/(\w{7}).*/, "$1"],
  [/^github\.com\/([^/]+\/[^/]+)\/?$/, "$1"],
  [/^gist\.github\.com\/[^/]+\/.+/, "gist"],
  [/^libera\.monerologs\.net\/.*/, "channel log"],
  [/^mrelay\.p2pool\.observer\/.+/, "relayed message"],
  [/^(?:arxiv|hexagonmath)\.org\/.+/, "paper"],
  [/\/.*/, ""],
];
export function nameOf(url: string): string {
  const { hostname, pathname } = new URL(url), at = hostname.replace(/^www\./, "") + pathname, [address, name] = SAYS.find(([a]) => a.test(at))!;
  // a day of a channel: /monero-dev/20261222
  const [, month, day] = name === "channel log" ? (/\/\d{4}(0[1-9]|1[0-2])(\d\d)$/.exec(at) ?? []) : [];
  return at.replace(address, name) + (month ? `, ${+day} ${MONTHS[+month - 1]}` : "");
}

/** What those of one line are called, in their order: one that is `given`, or by the address. A name that stands there already gets a number. */
export function namesOf(urls: readonly string[], given: readonly (string | undefined)[]): string[] {
  const names = urls.map((url, i) => given[i] || nameOf(url));
  return names.map((name, i) => { const n = names.slice(0, i).filter((x) => x === name).length; return n ? `${name} (${n + 1})` : name; });
}
