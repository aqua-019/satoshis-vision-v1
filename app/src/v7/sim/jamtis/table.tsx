/** What Address loom and The keyhole share of their page: the key that is picked, and what each of them can do. */
import "./keys.css";
import * as React from "react";
import { Choice } from "../parts";
import { useProtocol, type Protocol } from "../seraphis/now";
import { knows, row, type Key, type Table } from "./keys";

/** The keys of a protocol, and the one that is picked: `first` when a visit begins. */
export function useKeys(id: Protocol["id"], first: number) {
  const facts = useProtocol(id), keys: readonly Key[] = facts?.tiers ?? [], [picked, pick] = React.useState(first);
  return { facts, keys, at: Math.max(0, Math.min(picked, keys.length - 1)), pick };
}

interface Picks { keys: readonly Key[]; at: number; pick: (at: number) => void }

/** In the dock. Without keys there is nothing to choose. */
export const Which = ({ keys, at, pick }: Picks) => (keys.length ? <div className="keys"><Choice label="Which key" list={keys.map((k) => k.name)} at={at} pick={pick} /></div> : null);

/** The table, or for keys that it does not know what the facts say of each. A key can be picked here, too. */
export function KeyTable({ keys, at, pick, table }: Picks & { table: Table }) {
  const name = (k: Key, i: number) => <button type="button" aria-pressed={i === at} onClick={(e) => { e.stopPropagation(); pick(i); }}>{k.name}</button>;
  if (!knows(table, keys)) return keys.length ? (
    <div className="three">
      {keys.map((k, i) => <div key={i}><b>{name(k, i)}</b><p>Can {k.can}.{k.cannot ? ` Can’t ${k.cannot}.` : ""}</p></div>)}
    </div>
  ) : null;
  return (
    <table className="tb5 up">
      <thead><tr><th scope="col">Key</th>{table.does.map(([what]) => <th key={what} scope="col"><span>{what}</span></th>)}</tr></thead>
      <tbody>
        {keys.map((k, i) => (
          <tr key={k.name} onClick={() => pick(i)}>
            <th scope="row">{name(k, i)}</th>
            {row(table, i).map((says, j) => <td key={j}><i className={says === "yes" ? "y" : says === "no" ? "n" : "h"} /><span className="sr-only">{says}</span></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
