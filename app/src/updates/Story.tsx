/**
 * updates/Story.tsx — how it came to that, step by step, the oldest first.
 */

import { Chips, Out, Section } from "./bits";
import { Named } from "./Named";
import { useFacts } from "./useFacts";

export function Story() {
  const { story } = useFacts();
  return (
    <Section id="story" title="How it got here" sub="Step by step, the oldest first. The small number on each card is its source.">
      <ol className="u-story">
        {story.map((s, i) => (
          <li key={i} className="u-card">
            <span className="u-mono">{s.label}</span>
            <b>
              <Out to={s.links[0]} arrow={false}>
                {s.title}
              </Out>
              <Chips at={`step-${i}`} links={s.links} />
            </b>
            <p>
              <Named>{s.text}</Named>
            </p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
