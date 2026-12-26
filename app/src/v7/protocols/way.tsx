/** The five steps to the fork, from the facts of the day: for the page of all five, and for FCMP++. */
import * as React from "react";
import { stages } from "@/updates/snapshot/updates.json?stages";
import { Links } from "./below";
import { css } from "./kit";
import { stagesOf, useWhole, type Step } from "./whole";

/** The ref goes on the section that shows them. */
export const useStages = () => useWhole("stages", stages, stagesOf);

export function Way({ of }: { of: readonly Step[] | null }) {
  if (!of) return null;
  return (
    <ol className="way" style={css({ "--n": of.length })}>
      {of.map((s) => <li key={s.name} className={s.tone}><i /><span className="m">{s.name}</span><b>{s.state}</b><p>{s.text}</p><span className="src"><Links of={s.links} /></span></li>)}
    </ol>
  );
}
