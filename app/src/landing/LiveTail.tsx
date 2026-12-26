/** landing/LiveTail.tsx — the list in the middle of the console. What stands in it, and when, is in tail.ts. */
import * as React from "react";
import { hasData } from "@/data/feed-status";
import { shortHash, type MoneroLive } from "@/data/types";
import { CHROME_LABEL, chromeDetail, useChromeState } from "@/design/useOnline";
import { useIsoLayoutEffect } from "./bits";
import { clock, DASH, full, kB, type Figures } from "./figures";
import { EMPTY, step, type Row } from "./tail";

export const TAIL_KEYS = ["blocks", "mempool"] as const;

function useTail({ status, blocks, mempool, pool }: MoneroLive): readonly Row[] {
  const [tail, take] = React.useReducer(step, EMPTY);
  const read = status.mempool.at;
  const answered = hasData(status.blocks);
  // before the next picture, so that no figure stands above a list that has not got it yet
  useIsoLayoutEffect(() => {
    take({
      blocks: answered ? blocks : null,
      payments: read === null ? null : mempool,
      whole: pool === null,
      at: Math.floor((read ?? 0) / 1000),
    });
  }, [answered, blocks, read, mempool, pool]);
  return tail.rows;
}

function Line({ row }: { row: Row }) {
  return (
    <li className={row.fresh ? "h-new" : undefined} data-hm-row={row.kind} data-key={row.key}>
      {row.kind === "block" ? (
        <span>
          <b>{full(row.height)}</b> · {row.txs} tx · {kB(row.bytes)}
        </span>
      ) : (
        <span>
          <u>tx</u> {shortHash(row.key)} · {kB(row.bytes)}
          <span className="h-rate"> · {full(row.rate)} pcn/B</span>
        </span>
      )}
      <i>
        <s> · </s>
        {row.at === null ? DASH : clock(row.at)}
      </i>
    </li>
  );
}

export const LiveTail = React.memo(function LiveTail({ data, f }: { data: MoneroLive; f: Figures }) {
  const rows = useTail(data);
  const state = useChromeState(data.status, TAIL_KEYS);
  const why = chromeDetail(state, data.status, TAIL_KEYS);
  return (
    <ul className="h-tail" data-hm-tail>
      {rows.map((row) => (
        <Line key={row.key} row={row} />
      ))}
      {state === "live" ? null : (
        <li className="h-silent" data-hm-silent>
          {CHROME_LABEL[state]}
          {why ? ` · ${why}` : ""}
        </li>
      )}
      <li className="h-poolrow">
        <span>
          pool · <b>{f.pool}</b> tx · {f.poolSize} waiting
        </span>
      </li>
    </ul>
  );
});
