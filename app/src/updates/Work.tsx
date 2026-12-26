/**
 * updates/Work.tsx — the work on the upgrade: its releases, what happened in each repository, the pull requests, who does what,
 * who is ready for the fork, and what is being funded.
 *
 * All of it is of the daily facts, but two things that the site's server reads every hour: the state of a pull request, where that
 * was read after the last check, and the time of the last push to a repository.
 */

import * as React from "react";
import { apart } from "./apart";
import { Chips, More, Out, Section, Table } from "./bits";
import { useNow } from "./clock";
import { DAY, ago, day, dayAndYear } from "./dates";
import type { Happening, Person, PullState, Repo } from "./facts";
import { GITHUB, Named, placeOf, repoAt } from "./Named";
import { useFacts, useHourly } from "./useFacts";

const SINCE = "after the last check";

export function Work() {
  const { releases, people, funding } = useFacts();
  const leading = people.filter((p) => p.lead);
  const others = people.filter((p) => !p.lead);
  return (
    <Section
      id="work"
      title="The work"
      sub="Where the code lives, the pull requests that matter, and who is doing it. Select a mark on a lane to read what happened that day."
    >
      <ul className="u-releases">
        {releases.map((r) => (
          <li key={r.id} className="u-card">
            <span className="u-mono">{r.name}</span> <b>{r.value}</b>
            <p>
              <Named>{r.text}</Named>
              <Chips at={`release-${r.id}`} links={r.links} />
            </p>
          </li>
        ))}
      </ul>
      <Lanes />
      <Pulls />
      <h3>Who is doing what</h3>
      {leading.length > 0 && <People of={leading} />}
      {others.length > 0 && (
        <More label={`Show the other ${others.length}`}>
          <People of={others} />
        </More>
      )}
      <h3>Who is ready</h3>
      <WhoIsReady />
      {funding.length > 0 && (
        <>
          <h3>What is being funded</h3>
          <Funding />
        </>
      )}
    </Section>
  );
}

const HAPPENINGS: Record<Happening["kind"], string> = {
  opened: "Opened",
  merged: "Merged",
  tagged: "Tagged or released",
  closed: "Closed unmerged",
  comment: "Comment or commit",
};

/** The repositories, each with a lane of what happened there. All lanes have the same days. */
function Lanes() {
  const { repos, checkedAt } = useFacts();
  const days = repos.flatMap((r) => r.events.map((e) => Date.parse(e.on)));
  const to = Math.max(Math.floor(Date.parse(checkedAt) / DAY) * DAY, ...days);
  const from = Math.min(to - 14 * DAY, ...days);
  return (
    <>
      <ul className="u-legend" aria-hidden="true">
        {Object.entries(HAPPENINGS).map(([kind, words]) => (
          <li key={kind} data-what={kind}>
            {words}
          </li>
        ))}
      </ul>
      <ul className="u-repos">
        {repos.map((r) => {
          const repo = repoAt(r.href);
          return (
            <li key={r.name} className="u-card">
              <h3>
                <Out to={r.href} arrow={false}>
                  {r.name}
                </Out>
              </h3>{" "}
              <span>{r.role}</span>
              <p>
                <Named repo={repo}>{r.state}</Named>
              </p>
              <Lane of={r} from={from} to={to} />
              {repo ? <Ways to={repo} /> : <small><Out to={r.href}>Open</Out></small>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** How a mark is told from the others of its lane. */
const label = (e: Happening) => `${day(Date.parse(e.on))}: ${e.text}`;
/** The mark of a lane that is picked when the script comes. */
const picked = (lane: string) =>
  typeof document === "undefined" ? undefined : [...document.getElementsByName(lane)].find((el) => (el as HTMLInputElement).checked)?.getAttribute("aria-label");

/**
 * The marks of what happened, each at its day, or beside it where two would lie on one another. The one that is picked is read out
 * below: the newest, until the reader picks another. That one stays when newer facts come.
 */
function Lane({ of: { name, href, events: all }, from, to }: { of: Repo; from: number; to: number }) {
  const events = all.filter((e, i) => all.findIndex((other) => label(other) === label(e)) === i); // a thing that is told twice is one mark
  const lane = `lane ${name}`;
  const newest = events.length ? label(events[events.length - 1]) : undefined;
  const [pick, setPick] = React.useState(() => {
    const before = picked(lane);
    return before === newest ? undefined : before;
  });
  const now = events.some((e) => label(e) === pick) ? pick : newest;
  const gap = Math.min(5, 100 / Math.max(1, events.length - 1));
  const end = { room: 0, weight: 1e6 };
  const at = (on: string) => (100 * (Date.parse(on) - from)) / (to - from);
  const places = apart([{ ...end, x: -gap / 2 }, ...events.map((e) => ({ x: at(e.on), room: gap, weight: 1 })), { ...end, x: 100 + gap / 2 }]);
  return (
    <div className="u-lane" role="radiogroup" aria-label={`What happened in ${name}`} style={{ ["--gap" as never]: gap }}>
      {[from, (from + to) / 2, to].map((t) => (
        <span key={t} aria-hidden="true">
          {day(t)}
        </span>
      ))}
      {events.map((e, i) => (
        <React.Fragment key={label(e)}>
          <input
            type="radio"
            name={lane}
            checked={label(e) === now}
            onChange={() => setPick(label(e))}
            data-what={e.kind}
            aria-label={label(e)}
            style={{ left: `${places[i + 1].toFixed(2)}%` }}
          />
          <p>
            <b className="u-mono">{day(Date.parse(e.on))}</b> <Named repo={repoAt(href)}>{e.text}</Named>
          </p>
        </React.Fragment>
      ))}
      {events.length === 0 && <p>Nothing noted since {day(from)}.</p>}
    </div>
  );
}

/** Where a repository leads, and when somebody last pushed to it. The line of that stands from the start, so that nothing moves when the time comes. */
function Ways({ to: repo }: { to: string }) {
  const checked = Date.parse(useFacts().checkedAt);
  const pushed = Date.parse(useHourly().pushes?.of[repo] ?? "");
  const now = useNow();
  return (
    <>
      <small>
        <Out to={`${GITHUB}${repo}/pulls`}>Pull requests</Out> <Out to={`${GITHUB}${repo}/issues`}>Issues</Out> <Out to={`${GITHUB}${repo}/commits`}>Commits</Out>
      </small>
      <p className="u-push">
        Last push{" "}
        {pushed && now ? (
          <>
            <b>{now - pushed > 14 * DAY ? dayAndYear(pushed) : ago(pushed, now)}</b>
            {pushed > checked && ` · ${SINCE}`}
          </>
        ) : (
          "—"
        )}
      </p>
    </>
  );
}

const PULL_TONES: Record<PullState, string> = { open: "open", draft: "none", merged: "done", closed: "none" };

/** The pull requests. What the server has read of them counts from the last check on. */
function Pulls() {
  const { prs, milestone, checkedAt } = useFacts();
  const { states } = useHourly();
  const since = states && Date.parse(states.at) > Date.parse(checkedAt) ? states.of : {};
  const rows = { ahead: [] as Row[], over: [] as Row[] };
  for (const p of prs) {
    const id = `${p.repo}#${p.number}`;
    const state = since[id]?.state ?? p.state;
    rows[state === "open" || state === "draft" ? "ahead" : "over"].push([
      id,
      [
        <Out to={GITHUB + p.repo} arrow={false}>
          {p.repo}
        </Out>,
        <Out to={`${GITHUB}${p.repo}/pull/${p.number}`}>#{p.number}</Out>,
        p.title,
        <>
          <span className="u-state u-mono" data-tone={PULL_TONES[state]}>
            {state}
          </span>
          {state !== p.state && <small> {SINCE}</small>}
        </>,
        <Named repo={p.repo}>{p.last}</Named>,
      ],
    ]);
  }
  const table = (of: readonly Row[]) => <Table name="u-pulls" head={["Repository", "Number", "What it is", "State", "Last word"]} rows={of} />;
  return (
    <>
      <h3>Pull requests still open</h3>
      <p className="u-milestone">
        On the fork’s milestone:{" "}
        <Out to={milestone.href}>
          {milestone.closed} closed, {milestone.open} open
        </Out>
      </p>
      {rows.ahead.length > 0 && table(rows.ahead)}
      {rows.over.length > 0 && <More label={`Show the ${rows.over.length} merged or closed`}>{table(rows.over)}</More>}
    </>
  );
}
type Row = React.ComponentProps<typeof Table>["rows"][number];

function People({ of }: { of: readonly Person[] }) {
  return (
    <ul className="u-people">
      {of.map((p) => (
        <li key={p.name} id={placeOf(p.name)} className="u-card">
          <b>{p.name}</b> <span>{p.role}</span>
          <p>
            <Named>{p.text}</Named>
            <Chips at={`person-${p.name}`} links={p.links} />
          </p>
          {p.github && (
            <small>
              <Out to={GITHUB + p.github}>github.com/{p.github}</Out>
            </small>
          )}
        </li>
      ))}
    </ul>
  );
}

function WhoIsReady() {
  const { ready } = useFacts();
  return (
    <ul className="u-card u-ready">
      {ready.map((r, i) => (
        <li key={r.name}>
          <b>{r.name}</b>{" "}
          <span className="u-state u-mono" data-tone={r.tone}>
            {r.state}
          </span>
          <p>
            <Named>{r.text}</Named>
            <Chips at={`ready-${i}`} links={r.links} />
          </p>
        </li>
      ))}
    </ul>
  );
}

/** What is raised for whose work, in XMR, and on which day that was read. */
function Funding() {
  const { funding } = useFacts();
  return (
    <ul className="u-card u-funds">
      {funding.map((f, i) => (
        <li key={i} data-full={f.raised >= f.goal || undefined}>
          <b>
            <Named>{f.who}</Named>
          </b>{" "}
          <div>
            <Named>{f.what}</Named>
            <Chips at={`fund-${i}`} links={f.links} />
            {f.raised >= f.goal && <span> · complete</span>}
            <i>
              <i style={{ width: `${Math.min(100, (100 * f.raised) / f.goal)}%` }} />
            </i>
          </div>{" "}
          <p>
            {f.raised} of {f.goal} XMR{" "}
            <small>read {day(Date.parse(f.on))}</small>
          </p>
        </li>
      ))}
    </ul>
  );
}
