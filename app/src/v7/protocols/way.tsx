/** The five steps to the fork, from the facts of the day: for the page of all five, and for FCMP++. */
import * as React from "react";
import { stages } from "@/updates/snapshot/updates.json?stages";
import { Links } from "./below";
import { css } from "./kit";
import { useForkAfter } from "./lib/today";
import { stagesOf, useWhole, type Step } from "./lib/whole";

/** The ref goes on the section that shows them. */
export const useStages = () => useWhole("stages", stages, stagesOf);

/** `at` is when they were checked. The last of them is the fork itself, and a later check of that can say more of it. */
export function Way({ of, at }: { of: readonly Step[] | null; at: string }) {
  const fork = useForkAfter(at);
  if (!of) return null;
  return (
    <ol className="way" style={css({ "--n": of.length })}>
      {of.map((s) => {
        const later = s.id === "fork" ? fork : null;
        return <li key={s.name} className={s.tone}><i /><span className="m">{s.name}</span><b>{later?.label ?? s.state}</b><p>{later ? later.text : s.text}</p><span className="src"><Links of={s.links} /></span></li>;
      })}
    </ol>
  );
}
