/**
 * updates/Decisions.tsx — what is decided, what the developers lean to, and what is open. Each column shows four and folds the
 * rest.
 */

import { Chips, Out, Rest, Section } from "./bits";
import type { Decision, Tone } from "./facts";
import { Named } from "./Named";
import { TONES } from "./sources";
import { useFacts } from "./useFacts";

const COLUMNS: Record<Tone, { readonly title: string; readonly word: string }> = {
  done: { title: "Chosen so far", word: "chosen" },
  lean: { title: "Leaning", word: "leaning" },
  open: { title: "Still to choose", word: "open" },
};
const SHOWN = 4;

export function Decisions() {
  const { decisions } = useFacts();
  const columns = TONES.map((tone) => ({ tone, ...COLUMNS[tone], all: decisions.filter((d) => d.state === tone) }));
  return (
    <Section
      id="decisions"
      title="Decided, leaning, open"
      sub="Monero has no single decision-maker. A choice counts as made when the people doing the work have published it or acted on it."
    >
      <div className="u-meter u-mono" role="img" aria-label={columns.map((c) => `${c.all.length} ${c.word}`).join(", ")}>
        {columns.map((c) => (
          <span key={c.tone} data-tone={c.tone} style={{ flexGrow: c.all.length }}>
            {c.all.length} <b>{c.word}</b>
          </span>
        ))}
      </div>
      <div className="u-board">
        {columns.map((c) => (
          <div key={c.tone} data-tone={c.tone}>
            <h3 className="u-mono">
              {c.title} <span>{c.all.length}</span>
            </h3>
            <Choices of={c.all.slice(0, SHOWN)} />
            {c.all.length > SHOWN && (
              <Rest all={c.all.length}>
                <Choices of={c.all.slice(SHOWN)} />
              </Rest>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

function Choices({ of }: { of: readonly Decision[] }) {
  return (
    <ul>
      {of.map((d) => (
        <li key={d.id} className="u-card">
          <b>
            <Out to={d.links[0]} arrow={false}>
              {d.title}
            </Out>
          </b>
          <p>
            <Named>{d.text}</Named>
          </p>
          <small>
            <Named>{d.by}</Named>
            <Chips at={`decision-${d.id}`} links={d.links} />
          </small>
        </li>
      ))}
    </ul>
  );
}
