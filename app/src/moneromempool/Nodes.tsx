/**
 * moneromempool/Nodes.tsx — what the nodes say of themselves, and how old each answer is
 * (MM-5, XMRIRISH-20261223-37). `cells.ts` decides the rows.
 */

import * as React from "react";
import { TIER_MS } from "@/data/usePolling";
import { DASH, fAge, fI } from "./model";
import { nodeRows, type NodeFacts } from "./cells";
import { Head } from "./Plot";
import { Repro, type Facts } from "./Sheet";

/** The first characters of a hash: enough to tell two blocks of one height apart. */
const START = 10;

export function Nodes({ f, facts, tipAt, note }: { f: Facts; facts: NodeFacts; tipAt: number | null; note: string }) {
  const id = React.useId();
  const { now, blocks, reads, onOpen } = f;
  const top = blocks[0] ?? null;
  const rows = nodeRows(facts);
  const paces = [
    ["pool", TIER_MS.fast, reads.queue.last?.at ?? null],
    ["tip", TIER_MS.chain, tipAt],
    ["records", TIER_MS.record, reads.record?.at ?? null],
  ] as const;
  return (
    <section className="mm-cell mm-c mm-nodes" aria-labelledby={id} data-mm-nodes={facts.read ? "ok" : "none"}>
      <Head id={id} title="nodes" src={["node"]} gloss="what they say of themselves" note={note} />
      <p className="mm-gl">This site asks several public nodes, and does not say which one gave a figure.</p>
      <dl className="mm-rows">
        {rows.slice(0, 1).map((r) => (
          <div key={r.key}>
            <dt>{r.label}</dt>
            <dd data-mm-k={r.key}>{r.value}</dd>
          </div>
        ))}
        <div>
          <dt>newest block</dt>
          <dd data-mm-k="newest">
            {top ? (
              <button type="button" onClick={(e) => onOpen({ kind: "block", height: top.height }, e.currentTarget)}>
                {fI(top.height)} · {top.hash.slice(0, START)}…
              </button>
            ) : (
              DASH
            )}
          </dd>
        </div>
        {rows.slice(1).map((r) => (
          <div key={r.key}>
            <dt>{r.label}</dt>
            <dd data-mm-k={r.key}>
              {r.value}
              {r.note ? <span> · {r.note}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mm-gl">What a public node keeps to itself reads hidden. The site&apos;s own node will show it in V8.</p>
      <h3 className="mm-t3">how often they are read</h3>
      <dl className="mm-rows">
        {paces.map(([key, every, at]) => (
          <div key={key}>
            <dt>{key === "records" ? "block records" : key}</dt>
            <dd data-mm-k={`pace-${key}`}>
              every {every / 1000} s <span>· last {at === null ? DASH : `${fAge(now - at)} ago`}</span>
            </dd>
          </div>
        ))}
      </dl>
      <Repro path="/api/xmr/network">One answer of this site&apos;s own server, from the node that it asked.</Repro>
    </section>
  );
}
