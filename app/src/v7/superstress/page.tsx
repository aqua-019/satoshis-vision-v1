/**
 * Superstress: five apps that a reader runs at home, and the test chain that one of them joins.
 * Ported from #superstress in docs/v7-mockups/pages/src/operate.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useLocation } from "react-router-dom";
import { Pin, Stage, useStage } from "@/stage";
import { dmy } from "@/stage/draw";
import { useCheckedAt, useStanding } from "@/v7/standing";
import { APPS } from "./apps";
import { FIXED, STORE_ADDRESS } from "./facts";
import { Tunnel } from "./Tunnel";

import.meta.glob("./stills/index.ts", { eager: true });

const MINER = 'xmrig -o umbrel.local:8888 -u "Rig Name" -p x';
const day = (at: string) => dmy(Date.parse(at), true);
const tint = (name: string, colour: string) => ({ [name]: colour }) as React.CSSProperties;
/** The number of a figure, with or without an "about" before it. What is not one number of this unit is null. */
const measure = (f: { readonly value: string } | undefined, unit: string) => { const [n, u, more] = f?.value.replace(/^about /, "").split(" ") ?? []; return u === unit && !more && +n > 0 ? +n : null; };

function Out({ href, children, ...rest }: { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}{"\u00A0↗"}</a>;
}

/** Where a sentence of the daily facts comes from: the site of each source, and the number of a request or an issue there. */
function Sources({ of }: { of: readonly string[] }) {
  return <span className="src">{of.map((href, i) => {
    const { hostname, pathname } = new URL(href), at = hostname.replace(/^www\./, ""), n = pathname.match(/\/(?:pull|issues)\/(\d+)/)?.[1];
    return <React.Fragment key={href}>{i > 0 && " · "}<Out href={href}>{at === "libera.monerologs.net" ? "channel log" : at}{n && ` #${n}`}</Out></React.Fragment>;
  })}</span>;
}

/** A fixed fact: its words lead to where it stands, and the day beside them is the one on which it was read there. */
function Fixed({ id, children }: { id: keyof typeof FIXED; children: React.ReactNode }) {
  const { href, on } = FIXED[id];
  return <><Out href={href} data-fact={id}>{children}</Out>, <time dateTime={on}>{day(on)}</time></>;
}

/** False in the static file and until the page runs. Until then a button could do nothing, so it takes no focus and is a word. */
function useRuns() {
  const [runs, run] = React.useState(false);
  React.useEffect(() => run(true), []);
  return runs;
}

/** Says in its own place, for a moment, whether the browser took the text. */
function Copy({ text }: { text: string }) {
  const [said, say] = React.useState(""), runs = useRuns();
  React.useEffect(() => { if (!said) return; const t = setTimeout(say, 1500, ""); return () => clearTimeout(t); }, [said]);
  // a browser without a clipboard throws at once, and inside the promise that is a refusal, too
  const copy = () => { (async () => navigator.clipboard.writeText(text))().then(() => say("Copied"), () => say("Refused")); };
  return <><button type="button" className="cp" disabled={!runs} onClick={copy}>{said || "Copy"}</button><span className="sr-only" role="status">{said}</span></>;
}

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** An address can name a place on this page. Where the page is loaded the browser goes there itself, from another page of the site it does not. */
function useHash() {
  const { hash, key } = useLocation();
  useIsoLayoutEffect(() => {
    const at = hash && hash === window.location.hash ? document.getElementById(hash.slice(1)) : null;
    if (at && !at.matches(":target")) at.scrollIntoView();
  }, [hash, key]);
}

export default function Superstress() {
  useHash();
  const [open, setOpen] = React.useState(3), set = useStage(), runs = useRuns();
  const pick = (k: number) => { setOpen(k); set({ app: k }); };
  const versions = useStanding("versions"), fork = useStanding("fork"), fcmp = useStanding("protocols")?.find((p) => p.id === "fcmp");
  const versionsAt = useCheckedAt("versions"), forkAt = useCheckedAt("fork");
  const version = (id: string) => versions?.find((v) => v.id === id)?.value ?? "—";
  const app = APPS[open];
  const size = fcmp?.figures.find((f) => f.id === "size"), time = fcmp?.figures.find((f) => f.id === "verify");
  const kB = measure(size, "kB"), ms = measure(time, "ms");
  return (
    <>
      <Stage id="superstress" scene={() => import("./scene")}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Run the whole <em>stack yourself.</em></h1>
        <p className="lede">Five Monero apps on your own hardware, each fed by a node of your own. And a test chain you can join.</p>
        <Pin at={"app" + open} className="app" style={tint("--pin", app.colour)} aria-live="polite"><span className="m">{app.name} {version(app.id)}</span><b>{app.head}</b><p>{app.text}</p></Pin>
        <Pin at="storm" className="storm"><span className="m">The test chain</span><b>A chain that exists to be broken</b><p>Not mainnet. Test coins only.</p></Pin>
        <Pin at="node" className="node"><span className="m">Monero Node {version("monero-node")}</span><b>The node four of them read</b><p>Install it first. It is a mainnet node, not the test chain.</p></Pin>
        <div className="dock">
          <div className="seg" role="group" aria-label="Which app">{APPS.map((a, k) => <button type="button" key={a.id} disabled={!runs} aria-pressed={k === open} onClick={() => pick(k)}>{a.name}</button>)}</div>
          <a className="btn" href="#install">Install them ↓</a>
        </div>
      </Stage>
      <div className="wrap">
        <section className="b">
          <div className="sh">
            <div><h2 className="t">Five apps, <em>one at a time</em></h2><p>None of them is a service. They run on your box, read what your box can see, and hold no keys for anyone else.</p></div>
            <span className="src">{APPS.some((a) => version(a.id) !== "—") ? `Versions from the daily check of ${day(versionsAt)}` : "The daily facts name no version of these five right now"}</span>
          </div>
          <ul className="apps">
            {APPS.map((a) => (
              <li key={a.id} data-app={a.id} style={tint("--c", a.colour)}>
                <img src={a.img} width={780} height={930} alt="" loading="lazy" />
                <div><h3>{a.name} <span className="m">{version(a.id)}</span></h3><b>{a.head}</b><p>{a.text}</p></div>
                <div><span className="m">Why it matters</span><p>{a.why}</p><span className="need">{a.needs}</span></div>
              </li>
            ))}
          </ul>
          <p className="src under">What each app is and needs: <Fixed id="apps">the store’s own table</Fixed></p>
        </section>
        <section className="b two" id="install">
          <div>
            <h2 className="t">How to <em>install them</em></h2>
            <p className="mut">The store installs nothing by itself. It is a list that your Umbrel reads, so the order matters.</p>
            <ol className="st" data-install-steps>
              <li>Install <b>Monero Node</b> from Umbrel’s own store, and let it sync. Four of the five read it, and Superstress brings its own.</li>
              <li>Open <b>App Store</b>, then <b>Community App Stores</b>.</li>
              <li>Choose <b>Add</b> and paste <code>{STORE_ADDRESS}</code></li>
              <li>Install what you want from <Out href={STORE_ADDRESS}>the Brainchainz store</Out>. Only SuperAtomic wants <b>Bitcoin</b> and <b>Electrs</b> as well.</li>
            </ol>
          </div>
          <div>
            <div className="term">
              <div className="tb"><i /><i /><i /><span className="m">Another machine on your network</span></div>
              <div className="ln"><code><u>$</u> {MINER}</code><Copy text={MINER} /></div>
              <div className="ln out"><code>Points a miner at Superbrain</code></div>
              <p className="own"><b>Set your own wallet first.</b> Until then it mines for its makers, and after that 1% goes to them unless you switch it off. <span className="src">From <Fixed id="fee">the store’s own notes</Fixed></span></p>
            </div>
            <ul className="routes">
              <li><b>At home</b><p>Over your own network.</p></li>
              <li><b>Away</b><p>Over Tailscale, to your own machine.</p></li>
              <li><b>Unseen</b><p>Over Tor, so that neither end shows where it is.</p></li>
            </ul>
            <p className="src under"><Fixed id="node">Monero Node, by deverickapollo and CryptoGrampy</Fixed> · <Fixed id="swap">SuperAtomic’s source, GPLv3</Fixed></p>
          </div>
        </section>
        <section className="b two">
          <div>
            <h2 className="t">Broken on purpose, <em>before the fork</em></h2>
            <p className="mut">A stressnet is a copy of the network without real money. It is flooded with transactions and pushed to its limits, to find what breaks while breaking costs nothing.</p>
            <p className="mut">A fork can’t be taken back. So the new rules get their beating first, on a chain where a crash is a bug report.</p>
          </div>
          <ul className="figs">
            <li data-fig="tested"><span className="mut">What is tested here</span><b>{fcmp ? "FCMP++" : "—"}</b><p>{fcmp ? <>{fcmp.now} <Sources of={fcmp.links} /></> : "The daily facts say nothing of it right now."}</p></li>
            <li data-fig="fork"><span className="mut">When it comes to mainnet</span><b>{fork?.label ?? "—"}</b><p>{fork ? <>From the daily check of {day(forkAt)}. <Sources of={[fork.href]} /></> : "The daily facts say nothing of it right now."}</p></li>
            <li data-fig="panel"><span className="mut">A live panel here</span><b>There won’t be one</b><p>Superstress has no public address, on purpose. Everyone reads their own node, so no one can mislead them all. <span className="src"><Fixed id="alone">how it is built</Fixed></span></p></li>
          </ul>
        </section>
        <section className="b" id="explorer">
          <Tunnel check={kB && ms ? ms / kB : null}>
            <p className="src under">
              {size && time && kB && ms
                ? <>The time to check a block rests on two figures of the daily facts. {[size, time].map((f) => <span key={f.id} data-figure={f.id}>{f.name}: <Out href={f.links[0]}>{f.value}</Out>{f.note && `, ${f.note}`}. </span>)}</>
                : "The time to check a block rests on the size of a transaction and the time to verify it. The daily facts don’t give both in a form that this model can use right now."}
            </p>
          </Tunnel>
        </section>
      </div>
    </>
  );
}
