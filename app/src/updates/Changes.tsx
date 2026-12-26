/**
 * updates/Changes.tsx — what the fork would change, a card for each change: its drawing, its state, one line, its facts, and who
 * works on it. A card shows three facts and folds the rest.
 */

import { Chips, Out, Rest, Said, Section } from "./bits";
import { Drawing } from "./Drawing";
import type { Change } from "./facts";
import { Named } from "./Named";
import { useFacts } from "./useFacts";

const SHOWN = 3;

export function Changes() {
  const { changes } = useFacts();
  return (
    <Section id="changes" title="What changes" sub="Every change being built or argued for the fork, with its state at the last check.">
      <ul className="u-changes">
        {changes.map((c) => (
          <li key={c.id} className="u-card">
            <div className="u-lead">
              <Drawing of={c.id} />
              <h3>
                <Out to={c.href} arrow={false}>
                  {c.name}
                </Out>
              </h3>
              <span className="u-state u-mono" data-tone={c.tone}>
                {c.state}
              </span>
              <p>
                <Named>{c.text}</Named>
              </p>
            </div>
            <Points of={c} from={0} to={SHOWN} />
            {c.points.length > SHOWN && (
              <Rest all={c.points.length}>
                <Points of={c} from={SHOWN} />
              </Rest>
            )}
            <small>
              <Named>{c.who.join(", ")}</Named>
              <Chips at={`change-${c.id}`} links={[c.href]} />
            </small>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Points({ of, from, to }: { of: Change; from: number; to?: number }) {
  return (
    <ul>
      {of.points.slice(from, to).map((p, i) => (
        <li key={i}>
          <Said at={`change-${of.id}-${from + i}`} fact={p} />
        </li>
      ))}
    </ul>
  );
}
