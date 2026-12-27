/** Mission, below the meadow. */
import * as React from "react";
import { Link } from "react-router-dom";
import { dotg, useDrawing } from "@/stage/draw";
import { R } from "../../../scripts/routes.mjs";
import type { COUNTED_BY, GENERATIONS } from "./facts";
import count from "./requests.json";

const KINDS = [
  ["code", "Code and styles", "#7CF2A6"], ["live", "Live figures", "#8FD0FF"], ["letters", "Letters", "#FFD59A"],
  ["pages", "Pages", "#F5EFE6"], ["pictures", "Pictures", "#D7A6FF"],
] as const;
const ALL = KINDS.reduce((n, [kind]) => n + count.kinds[kind], 0);
const across = (w: number) => (w < 560 ? 26 : 39);

const PROMISES = [
  ["Nobody measures you", "No analytics, no cookies, no accounts, no fingerprinting.", "connect-src 'self'"],
  ["Even the letters are ours", "The typefaces come from this address, so no font company learns which page you opened.", "14 font files, no CDN"],
  ["It works without JavaScript", "Tor Browser at its safest level reads every page.", "verify-nojs"],
  ["No gatekeeper", "No CAPTCHA, no “checking your browser”. We left them out on purpose, and for good.", "not in the code"],
  ["Others never see you", "Our server fetches the prices and the node lists. A site that you open from here isn’t told where you came from.", "Referrer-Policy: no-referrer"],
  ["What is still true", "We keep no log, but we have a host, and like every host it sees that a page was read.", "said, because hiding it would be worse"],
];

/**
 * The operator's name on X, which only the operator can give. Until then the slot says that it is
 * open: on the page that says who runs this, nobody guesses one.
 */
const OPERATOR: { handle: string; href: string } | null = null;

/** A dot for each request, and beside it the field of those that went to anybody else. */
function Requests() {
  const ours = useDrawing(count, (c, w) => {
    const n = across(w), g = w / n;
    let i = 0;
    for (const [kind, , colour] of KINDS) for (let j = 0; j < count.kinds[kind]; j++, i++) {
      const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      dotg(c, ((i % n) + 0.5) * g, (Math.floor(i / n) + 0.5) * g, g * 0.31, colour, 0.55 + 0.45 * h);
    }
  });
  const others = useDrawing(count, (c, w, h) => {
    const W = ours.current!.clientWidth, g = W / across(W);
    for (let y = 0.5; y < h / g; y++) for (let x = 0.5; x < w / g; x++) dotg(c, x * g, y * g, 1.1, "#8A8378", 0.28);
  });
  const rows = { "--wide": Math.ceil(ALL / 39), "--narrow": Math.ceil(ALL / 26) } as React.CSSProperties;
  return (
    <div className="reqs" style={rows}>
      <div>
        <div className="m low">To xmr.irish <b>{ALL.toLocaleString("en-US")}</b></div>
        <div ref={ours} className="dots" role="img" aria-label={`${ALL} dots, one for each request to xmr.irish`} />
      </div>
      <div>
        <div className="m low">To anybody else <b>{count.elsewhere}</b></div>
        <div ref={others} className="dots" role="img" aria-label="An empty field: no request to any other address" />
      </div>
    </div>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function Below(facts: { COUNTED_BY: typeof COUNTED_BY; GENERATIONS: typeof GENERATIONS }) {
  return (
    <>
      <section className="b" data-site-section="requests">
        <div className="sh">
          <div>
            <h2 className="t">{ALL.toLocaleString("en-US")} requests, <em>none to anyone else</em></h2>
            <p>We opened all {count.pages} pages of this version in a real browser and wrote down everything it asked for. A test does this again before every change.</p>
          </div>
          <span className="src">Counted {day(count.day)} · <a href={facts.COUNTED_BY}>the test ↗</a></span>
        </div>
        <Requests />
        <ul className="kd">
          {KINDS.map(([kind, name, colour]) => <li key={kind} data-kind={kind}><i style={{ background: colour }} />{name} <span className="num">{count.kinds[kind]}</span></li>)}
        </ul>
      </section>

      <section className="b" data-site-section="promises">
        <div className="say">
          <p>xmr.irish exists to make one argument legible: that a transparent ledger is a surveillance ledger, and that Monero's privacy is an architecture rather than a setting.</p>
          <p>It is a teaching tool and a blockchain explorer at the same time — the explanations sit beside the live chain they describe, so a claim on this site can be checked against the numbers on the same screen.</p>
        </div>
        <div className="sh"><div><h2 className="t">Six promises <em>you can check</em></h2><p>Each one names what holds it in place.</p></div></div>
        <ul className="prom">
          {PROMISES.map(([head, says, by]) => <li key={head}><b>{head}</b><p>{says}</p><span className="num">{by}</span></li>)}
        </ul>
      </section>

      <section className="b" data-site-section="generations">
        <div className="sh"><h2 className="t">The seventh <em>of its kind</em></h2></div>
        <ol className="gens">
          {facts.GENERATIONS.map((g) => (
            <li key={g.no} className={g.no === 7 ? "now7" : undefined} data-fact={g.href && ""}>
              <b>{g.no}</b><p>{g.says}</p>
              {g.href ? <span className="src"><a href={g.href}>{g.day} ↗</a></span> : null}
            </li>
          ))}
        </ol>
      </section>

      <section className="b two2" data-site-section="support">
        <div>
          <h2 className="t">Keep it <em>open</em></h2>
          <p className="mut lead">There are no ads and no sponsors. People who want this to exist pay for the hosting, the nodes and the work.</p>
        </div>
        <div>
          <ul className="agst">
            <li>
              <b>Give some XMR</b><p>Through Kuno, a page for Monero projects. How much has come in is written there.</p>
              <a className="btn" data-support-link href="https://kuno.anne.media/fundraiser/tu3b/" target="_blank" rel="noopener noreferrer">Donate XMR · Kuno →</a>
            </li>
            <li><b>Or run a node</b><p>It helps the network that this site explains.</p><Link className="btn" to={R.OPERATE_NODE}>Run a node</Link></li>
            <li><b>Or mine a little</b><p>Best through P2Pool, where no operator holds your share.</p><Link className="btn" to={R.OPERATE_MINE}>Mine Monero</Link></li>
          </ul>
          <p className="who" data-site-section="operator">
            <span className="m low">Who runs this</span>
            {OPERATOR
              ? <a data-operator-link="linked" href={OPERATOR.href} target="_blank" rel="noopener noreferrer">{OPERATOR.handle} · X</a>
              : <span data-operator-link="pending">X · handle pending</span>}
            <span>no company · no sponsor</span>
          </p>
        </div>
      </section>
    </>
  );
}
