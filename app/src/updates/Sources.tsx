/**
 * updates/Sources.tsx — every source of the page once, in the order of the numbers beside the facts, with the way back to the
 * first place that names it.
 */

import { Out, Section } from "./bits";
import { sectionOf } from "./sections";
import { useSources } from "./useFacts";

export function Sources() {
  const sources = useSources();
  return (
    <Section
      id="sources"
      title="Sources"
      sub="Every log page, thread, note and statement the sections above draw on, with its permalink. The numbers match the small numbers beside the claims; the arrow after each takes you back to where it is used. What the live wire lists has its own link beside it."
    >
      <ol className="u-sources">
        {[...sources.values()].map((s) => (
          <li key={s.url} id={`s-${s.n}`}>
            <b>{s.n}</b>
            <span>
              <Out to={s.url}>{s.name}</Out>
              <small>{`${s.kind} · used ${s.used} time${s.used === 1 ? "" : "s"} · ${sectionOf(s.section)}`}</small>
            </span>
            <a href={`#c-${s.n}`} aria-label={`Back to where source ${s.n} is used`}>
              {"↩\ufe0e" /* the sign and not the picture of it */}
            </a>
          </li>
        ))}
      </ol>
    </Section>
  );
}
