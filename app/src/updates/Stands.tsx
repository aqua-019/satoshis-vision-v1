/**
 * updates/Stands.tsx — where the upgrade stands: its five stages, each with its state in words and in the shape of its mark.
 */

import * as React from "react";
import { Chips, Section } from "./bits";
import { Named } from "./Named";
import { sectionOf } from "./sections";
import { useFacts } from "./useFacts";

export function Stands() {
  const { stages } = useFacts();
  return (
    <Section id="stands" title="Where it stands">
      <ol className="u-stages">
        {stages.map((s) => (
          <li key={s.id} data-tone={s.tone}>
            <i />
            <span className="u-mono">{s.name}</span>
            {sectionOf(s.to) ? <a href={`#${s.to}`}>{s.state}</a> : <b>{s.state}</b>}
            <p>
              <Named>{s.text}</Named>
              <Chips at={`stage-${s.id}`} links={s.links} />
            </p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
