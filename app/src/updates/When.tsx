/**
 * updates/When.tsx — the dates: what is known about when the fork comes, the line of the targets people voiced, how the poll
 * went, and how early people guess it could be. No target is a date, and nothing here calls one that.
 */

import { Chips, Out, Said, Section, useLater } from "./bits";
import { useNow } from "./clock";
import { DAY, day } from "./dates";
import { GUESSES_FROM, type Fact, type Target } from "./facts";
import { Named } from "./Named";
import { TargetLine } from "./TargetLine";
import { useFacts } from "./useFacts";

/** What the shape of a mark says, in words. */
const KINDS: Record<Target["kind"], string> = { meeting: "Meeting", due: "Due", target: "Target", outside: "From outside" };

/** Whether the day of a target is over. A month, a season or `About 8 Jan` is placed only roughly and has no such day. */
const isPast = (t: Target, now: number | null) => now !== null && (!t.approx || /^\d{1,2} /.test(t.label)) && Date.parse(t.at) + DAY <= now;

export function When() {
  const { fork, targets, activation } = useFacts();
  const now = useNow();
  return (
    <Section id="when" title={fork.set ? "Targets voiced" : "Targets voiced, not dates set"} inParts>
      {fork.points.length > 0 && (
        <ul className="u-points">
          {fork.points.map((p, i) => (
            <li key={i}>
              <Said at={`plan-${i}`} fact={p} />
            </li>
          ))}
        </ul>
      )}
      <p className="u-sub">Green circles are targets someone named. Cream squares are meetings and due dates. Orange diamonds are dates from outside.</p>
      <div ref={useLater("line")} className="u-card u-pad u-later">
        <div className="u-scroll">
          <TargetLine targets={targets} now={now} isPast={isPast} />
        </div>
        <ol className="u-targets">
          {targets.map((t, i) => {
            const past = isPast(t, now);
            return (
              <li key={i} id={`target-${i + 1}`} data-kind={t.kind} data-past={past || undefined}>
                <span className="u-sr">{KINDS[t.kind]}: </span>
                <Out to={t.links[0]}>{t.label}</Out>{" "}
                <span>
                  · <Named>{t.text}</Named>
                  <Chips at={`target-${i}`} links={t.links} />
                  {past && <small> · {t.kind === "target" ? "passed" : "date passed"}</small>}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="u-two">
        <Poll />
        {activation.length > 0 && <Guesses now={now} />}
      </div>
    </Section>
  );
}

const page = (url: string) => url.split("#")[0];
/** What the story says about a thing: the step of the same day that names the same page. */
const told = (story: readonly (Fact & { readonly on: string })[], on: string, href: string) =>
  story.find((s) => s.on === on && s.links.some((l) => page(l) === page(href)))?.text;

function Poll() {
  const { poll, story } = useFacts();
  return (
    <div ref={useLater("poll")} className="u-card u-pad u-later">
      <h3>The {day(Date.parse(poll.on))} straw poll</h3>
      <p>
        <Named>{told(story, poll.on, poll.href) ?? ""}</Named> <Out to={poll.href}>Meeting log</Out>
        <Chips at="poll" links={[poll.href]} />
      </p>
      <ol className="u-poll">
        {poll.rows.map((r, k) => (
          <li key={k}>
            <p>
              <b>{r.id}</b> {r.text}
            </p>
            <div role="img" aria-label={poll.columns.map((c, i) => `${c} ${r.votes[i]}`).join(", ")}>
              {r.votes.map((n, i) => n > 0 && <span key={i} data-vote={i} style={{ flexGrow: n }}>{n}</span>)}
            </div>
          </li>
        ))}
      </ol>
      <ul className="u-votes" aria-hidden="true">
        {poll.columns.map((c, i) => (
          <li key={i}>
            <i data-vote={i} />
            <span>{c}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const YEAR = new Date(GUESSES_FROM).getUTCFullYear();
const quarter = (month: number) => `Q${Math.min(4, Math.floor(month / 3) + 1)} ${YEAR}`;
const along = (month: number) => `${(month / 12) * 100}%`;

function Guesses({ now }: { now: number | null }) {
  const { activation } = useFacts();
  const today = now === null ? 0 : ((now - GUESSES_FROM) / (Date.UTC(YEAR + 1, 0) - GUESSES_FROM)) * 12;
  return (
    <div ref={useLater("guesses")} className="u-card u-pad u-later">
      <h3>Earliest activation, as guessed aloud</h3>
      <p>What people answered in the same poll, each placed roughly on the year. Not a schedule.</p>
      <div className="u-scroll">
        <div className="u-guesses">
          <ol>
            {activation.map((g, i) => (
              <li key={i}>
                <b>
                  <Named>{g.who}</Named>
                </b>{" "}
                <span>
                  <span data-words={g.month < 6 ? "after" : "before"} style={{ width: along(g.month) }}>
                    <span>{g.text}</span>
                    <span className="u-sr"> ({quarter(g.month)})</span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <div aria-hidden="true">
            {[0, 3, 6, 9].map((m) => (
              <span key={m}>{quarter(m)}</span>
            ))}
            {today > 0 && today < 12 && <i style={{ left: along(today) }} />}
          </div>
        </div>
      </div>
    </div>
  );
}
