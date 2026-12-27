/** The figures that the daily facts have of one protocol, for The new engine and The keyhole. In a file of its own, because Address loom shows none. */
import type { Protocol } from "./now";

/** Some of its figures in a row, each with its name and its note. */
export function Figures({ of, ids }: { of?: Protocol; ids: readonly string[] }) {
  const all = ids.flatMap((id) => of?.figures?.find((f) => f.id === id) ?? []);
  if (!all.length) return null;
  return (
    <div className="three">
      {all.map((f) => <div key={f.id}><b className="fig">{f.value}</b><p><span style={{ color: "var(--tx)" }}>{f.name}{f.note ? ":" : "."}</span>{f.note ? ` ${f.note}.` : ""}</p></div>)}
    </div>
  );
}
