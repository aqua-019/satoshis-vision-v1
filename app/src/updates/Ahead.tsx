/**
 * updates/Ahead.tsx — what happens next: the three targets whose day is not over and comes first. The static page knows no day but
 * the one of the last check, and goes by that.
 */

import { Out, Section } from "./bits";
import { useNow } from "./clock";
import { DAY } from "./dates";
import type { Target } from "./facts";
import { Named } from "./Named";
import { useFacts } from "./useFacts";

const KINDS: Record<Target["kind"], string> = { meeting: "Meeting or due date", due: "Meeting or due date", target: "Target voiced", outside: "Outside date" };

export function Ahead() {
  const { checkedAt, targets } = useFacts();
  const now = useNow() ?? Date.parse(checkedAt);
  const next = targets.filter((t) => Date.parse(t.at) + DAY > now).slice(0, 3);
  return (
    <Section id="ahead" title="What happens next" sub="The next dated things on the list. This page changes when they do.">
      {next.length > 0 ? (
        <ol className="u-ahead">
          {next.map((t) => (
            <li key={`${t.at} ${t.label} ${t.text}`} className="u-card">
              <span className="u-mono">{KINDS[t.kind]}</span> <b>{t.label}</b>
              <p>
                <Named>{t.text}</Named>{" "}
                <Out to={t.links[0]}>
                  Source<span className="u-sr"> for {t.label}</span>
                </Out>
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p>No date on the list is still ahead.</p>
      )}
    </Section>
  );
}
