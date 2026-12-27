/**
 * landing/Console.tsx — the first screen: at the left the check of a ring, the fees and the chain, in the middle the name and
 * the live tail, at the right the network. The name comes first in the document, so the page's heading does too.
 */
import * as React from "react";
import type { MoneroLive } from "@/data/types";
import { useApiStatus } from "@/data/useApiStatus";
import { NodeProvenance } from "@/design/provenance";
import { Clover, Tag } from "./bits";
import type { Census } from "./census";
import { DASH, full, kB, TIERS, TRANSFER_BYTES, type Bar, type Figures } from "./figures";
import { LiveTail } from "./LiveTail";
import { Ring } from "./Ring";

const Bars = ({ of, children }: { of: readonly Bar[]; children?: React.ReactNode }) => (
  <div className="h-bars">
    {of.map((bar) => (
      <i key={bar.key} style={{ height: `${bar.high}%` }} title={bar.title} />
    ))}
    {children}
  </div>
);

const Fees = React.memo(function Fees({ data, f }: { data: MoneroLive; f: Figures }) {
  const all = f.next?.reduce((sum, w) => sum + w.bytes, 0) ?? 0;
  return (
    <div className="h-mod">
      <h2>
        Fees right now <NodeProvenance source="node" keys={["fees", "mempool"]} status={data.status} />
      </h2>
      <table className="h-fees">
        <thead>
          <tr>
            <th scope="col">Tier</th>
            <th scope="col">pcn / byte</th>
            <th scope="col">A transfer costs</th>
            <th scope="col">Waiting</th>
          </tr>
        </thead>
        <tbody>
          {TIERS.map((tier, i) => (
            <tr key={tier.name}>
              <th scope="row">
                <i style={{ background: tier.hue }} />
                {tier.name}
              </th>
              <td>{f.fees[i].rate}</td>
              <td>{f.fees[i].transfer}</td>
              <td>{f.fees[i].waiting}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="h-tierbar" role="img" aria-label="The next block's bytes by fee tier">
        {f.next?.map((w, i) =>
          w.bytes ? <i key={TIERS[i].name} style={{ width: `${(w.bytes / all) * 100}%`, background: TIERS[i].hue }} title={`${TIERS[i].name} · ${kB(w.bytes)}`} /> : null,
        )}
      </div>
      <p className="h-cap">
        Transfer: 1 in, 2 out, about <b>{full(TRANSFER_BYTES)}</b> bytes.
      </p>
    </div>
  );
});

const Vitals = React.memo(function Vitals({ data, f: { weights, gaps } }: { data: MoneroLive; f: Figures }) {
  return (
    <div className="h-mod">
      <h2>
        Chain vitals <NodeProvenance source="node" keys={["blocks", "network"]} status={data.status} />
      </h2>
      <div className="h-vitals">
        <div>
          <Bars of={weights.bars}>
            {weights.median ? (
              <div className="h-lip" style={{ bottom: `${weights.median.at}%` }}>
                <span>median {weights.median.name}</span>
              </div>
            ) : null}
          </Bars>
          <p className="h-cap">
            Weight · last <b>{weights.bars.length || DASH}</b> blocks
          </p>
        </div>
        <div>
          <Bars of={gaps.bars} />
          <p className="h-cap">
            Block gap · avg <b>{gaps.average}</b>
          </p>
        </div>
      </div>
    </div>
  );
});

const ReadFrom = React.memo(function ReadFrom() {
  const cascade = useApiStatus().data?.cascade;
  return (
    <div className="h-mod">
      <h2>
        Read from <Tag>{cascade?.referenceCount ?? DASH} public nodes</Tag>
      </h2>
      <ul className="h-hosts">
        {cascade?.referenceHosts.map((host) => (
          <li key={host} title={host}>
            {host.replace(/:\d+$/, "")}
          </li>
        ))}
      </ul>
    </div>
  );
});

const NAME = (
  <>
    XMR<em>.</em>IRISH
  </>
);
interface ConsoleProps {
  readonly data: MoneroLive;
  readonly f: Figures;
  readonly census: Census;
  readonly orb: React.Ref<HTMLDivElement>;
  readonly glow: React.Ref<HTMLSpanElement>;
}
export function Console({ data, f, census, orb, glow }: ConsoleProps) {
  return (
    <section className="h-hero" aria-labelledby="page-title">
      <div className="h-console">
        <div className="h-pane h-mid">
          <div className="h-mast">
            <Clover />
            <div className="h-title">
              <h1 id="page-title" className="h-name">
                {NAME}
              </h1>
              {/* the name once more, over itself: it glows when the boot lands, and is nowhere at any other time */}
              <span className="h-name h-hot" aria-hidden="true" ref={glow}>
                {NAME}
              </span>
            </div>
          </div>
          <p className="h-say">Monero, live. Read from public nodes, checked on this screen.</p>
          <div className="h-rule" />
          <h2>
            Live tail <NodeProvenance source="node" keys={["blocks", "mempool", "network", "fees"]} status={data.status} />
          </h2>
          <LiveTail data={data} f={f} />
          <dl className="h-stats">
            <div>
              <dt>Height</dt>
              <dd data-hm="height">{f.height}</dd>
            </div>
            <div>
              <dt>Pool</dt>
              <dd data-hm="pool">
                {f.pool}<small> tx</small>
              </dd>
            </div>
            <div>
              <dt>Fee, normal tier</dt>
              <dd data-hm="fee">
                {f.fee}<small> pcn/B</small>
              </dd>
            </div>
            <div>
              <dt>Hashrate</dt>
              <dd data-hm="hashrate">
                {f.hashrate}<small> GH/s</small>
              </dd>
            </div>
          </dl>
        </div>
        <div className="h-pane h-left">
          <Ring />
          <Fees data={data} f={f} />
          <Vitals data={data} f={f} />
          <ReadFrom />
        </div>
        <div className="h-pane h-right">
          <h2>
            Network <NodeProvenance source="network" phase={census.phase} detail="monero.fail census" />
          </h2>
          <div className="h-orb" ref={orb} data-hm-orb />
          <p className="h-census" data-hm-census>
            <span className="h-dot" style={{ background: "#ff6600" }} />
            <b>{census.clear}</b> clearnet &nbsp; <span className="h-dot" style={{ background: "#ffd89b" }} />
            <b>{census.tor}</b> Tor &nbsp;{" "}
            <span className="h-of">
              <b>{census.reach}</b> of <b>{census.seen}</b> reachable
            </span>
            <span className="h-why">
              Each light is one reachable node; positions are not geographic. The belt is the pool and the last blocks, one grain per 100 bytes.
            </span>
          </p>
        </div>
      </div>
      <a className="h-cue" href="#live">
        Scroll
      </a>
    </section>
  );
}
