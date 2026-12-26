/**
 * updates/Named.tsx — a text of the facts with what it names: somebody who is among the people of the page leads to what they do,
 * and in a text about one repository a number leads to the pull request or the issue there.
 */

import * as React from "react";
import type { Person } from "./facts";
import { useFacts } from "./useFacts";

export const GITHUB = "https://github.com/";

/** The repository at an address of GitHub, if it is the address of one. */
export const repoAt = (href: string) => /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)$/.exec(href)?.[1];

/** The numbers of pull requests and issues in a text about a repository. The number of a meeting is none of them. */
export const issuesIn = (text: string) => [...text.matchAll(/(meeting |Tech )?#(\d+)/g)].flatMap(([, meeting, number]) => (meeting ? [] : number));

/** Where on the page it stands what somebody does. */
export const placeOf = (name: string) => `p-${name.toLowerCase().replace(/[^\w-]+/g, "-")}`;

/** Splits a text into what stands between, what stands right before a name or a number, and that itself, over and over. */
const known = new WeakMap<readonly Person[], RegExp>();
function splitter(people: readonly Person[]): RegExp {
  let made = known.get(people);
  if (!made) {
    const names = people.map(({ name }) => name.replace(/\W/g, "\\$&")).sort((a, b) => b.length - a.length);
    known.set(people, (made = new RegExp(`(^|[^\\w/@.-])(#\\d+|${names.join("|")})(?![\\w-]|[./]\\w)`)));
  }
  return made;
}

export function Named({ children, repo }: { children: string; repo?: string }) {
  const parts = children.split(splitter(useFacts().people));
  const out: React.ReactNode[] = [];
  let text = parts[0];
  for (let i = 1; i < parts.length; i += 3) {
    const [before, name, after] = parts.slice(i, i + 3);
    text += before;
    if (name[0] === "#" && (!repo || !issuesIn(text + name).includes(name.slice(1)))) text += name;
    else {
      const to = name[0] === "#" ? { href: `${GITHUB}${repo}/issues/${name.slice(1)}`, target: "_blank", rel: "noopener noreferrer" } : { href: `#${placeOf(name)}` };
      out.push(text, <a key={i} className="u-in" {...to}>{name}</a>);
      text = "";
    }
    text += after;
  }
  return <>{[...out, text]}</>;
}
