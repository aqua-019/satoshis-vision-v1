/** landing/Strip.tsx — the network right now, in six figures. */
import * as React from "react";
import { useFreshSecond } from "@/design/useFreshClock";
import type { Census } from "./census";
import { ago, DASH, type Figures } from "./figures";
import * as page from "./names";

/** The age of the newest block, by the second. Only this small text is drawn again for it. */
function TipAge({ at }: { at: number | null }) {
  useFreshSecond();
  return <>{at === null ? DASH : ago(at, Date.now())}</>;
}

export const Strip = React.memo(function Strip({ f, census }: { f: Figures; census: Census }) {
  return (
    <section className="h-sec" id="live" aria-labelledby="h-live">
      <span className="h-eyebrow">{page.live.name}</span>
      <h2 id="h-live">The network, right now</h2>
      <dl className="h-strip">
        <div>
          <dt>Height</dt>
          <dd>
            {f.height}
            <small>
              tip <TipAge at={f.tipAt} /> ago
            </small>
          </dd>
        </div>
        <div>
          <dt>Pool</dt>
          <dd>
            {f.pool} tx<small>{f.poolSize} waiting</small>
          </dd>
        </div>
        <div>
          <dt>Next block</dt>
          <dd>
            {f.fill}
            <small>of the {f.limit} limit</small>
          </dd>
        </div>
        <div>
          <dt>Fee, normal</dt>
          <dd>
            {f.fee}
            <small>piconero per byte</small>
          </dd>
        </div>
        <div>
          <dt>Hashrate</dt>
          <dd>
            {f.hashrate} GH/s<small>from difficulty</small>
          </dd>
        </div>
        <div>
          <dt>Nodes</dt>
          <dd>
            {census.reach}
            <small>
              {census.clear} clearnet · {census.tor} Tor seen
            </small>
          </dd>
        </div>
      </dl>
    </section>
  );
});
