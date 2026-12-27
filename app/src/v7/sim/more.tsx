/** What stands round every simulator, a new one or an old one: its colours, its chip and the way to the others. */
import * as React from "react";
import { HUES, SIMS } from "./list";
import { opens, toTop } from "./open";

export const hueOf = (id: string): React.CSSProperties => {
  const [hue, pale] = HUES[SIMS.find((s) => s.id === id)!.group];
  return { "--hue": hue, "--hue2": pale } as React.CSSProperties;
};

export const Model = () => <span className="chip model">Model, not live data</span>;

/** The one that is open is not loaded again: its link leads to its top. */
const stay = (e: React.MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  toTop();
};

export function More({ at }: { at: string }) {
  return (
    <section className="b">
      <div className="sh"><div><h2 className="t">All <em>twenty-one</em></h2></div></div>
      <nav className="more21" aria-label="All simulators">
        {SIMS.map((s) => (
          <a
            key={s.id} href={s.href} style={{ "--c": HUES[s.group][0] } as React.CSSProperties}
            {...(s.id === at ? { "aria-current": "page", onClick: stay } as const : { onPointerEnter: () => { opens(s.id)().catch(() => {}); } })}
          >
            <b>{s.name}</b><span>{s.what}</span>
          </a>
        ))}
      </nav>
    </section>
  );
}
