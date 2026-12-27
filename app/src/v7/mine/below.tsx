/** Mine, under the picture: you and the network, three ways, the warning, the four systems, and why there is always something to mine for. */
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { Photo } from "@/stage";
import { dmy, txt, useDrawing } from "@/stage/draw";
import { R } from "../../../scripts/routes.mjs";
import { Out, Src, Term, Ways } from "../node/parts";
import { useStanding } from "../standing";
import { COMMANDS as C } from "./lists/commands";
import { FACTS as F } from "./lists/facts";
import { CPUS, SLOWEST, day, dollars, equals, grains, wait, xmr } from "./rig";

const SYSTEMS = [
  { id: "windows", name: "Windows", sub: "ready-made programs" },
  { id: "linux", name: "Linux", sub: "ready-made or from source" },
  { id: "macos", name: "macOS", sub: "P2Pool is a short build" },
  { id: "android", name: "Android", sub: "Termux and a compiler" },
];

const MONERO = <Out href="https://www.getmonero.org/downloads/">Monero</Out>;
const P2POOL = <Out href="https://github.com/SChernykh/p2pool/releases/latest">P2Pool</Out>;
const XMRIG = <Out href="https://github.com/xmrig/xmrig/releases/latest">XMRig</Out>;

/** What holds on every system. */
const Works = () => <li>XMRig shows its own speed, and P2Pool logs each share it takes from you. Both together mean that it works.</li>;
const Paid = () => <li>The address in the P2Pool line is the one that gets paid.</li>;
const Ports = () => <li>Nothing here opens your router. For more peers, open ports 18080 and 37888 yourself. Leave 3333 closed, because that is where P2Pool waits for your own miners.</li>;

export default function Below() {
  const live = useMoneroLive(), chain = hasData(live.status.network);
  const bytes = chain && live.databaseSize > 0 ? live.databaseSize : null;
  const network = chain && live.hashrate > 0 ? live.hashrate : null, difficulty = chain && live.difficulty > 0 ? live.difficulty : null;
  const paid = hasData(live.status.blocks) ? live.blocks.map((b) => b.reward).filter((r) => r > 0) : [];
  const reward = paid.length ? paid.reduce((a, b) => a + b) / paid.length : null, price = hasData(live.status.market) && live.price > 0 ? live.price : null;
  const versions = useStanding("versions"), newest = (id: string) => versions?.find((v) => v.id === id);

  /* you, and how many of you the network is */
  const [pick, setPick] = React.useState(2), [said, say] = React.useState("");
  const of = (k: number) => {
    const { name, rate } = CPUS[k], earns = network && reward ? day(network, rate, reward) : null;
    return { name, rate, many: network ? equals(network, rate) : "—", alone: difficulty ? wait(difficulty, rate) : "—", earns: earns ? xmr(earns) : "—", worth: earns && price ? dollars(earns * price) : "—" };
  };
  const you = of(pick), dots = network ? grains(network, you.rate) : 0, most = network ? grains(network, SLOWEST) : 0;
  const choose = (k: number) => {
    const c = of(k);
    setPick(k);
    say([
      `${c.name}.`,
      network ? `The network equals ${c.many} of them.` : "How large the network is hasn’t come through.",
      difficulty && `A block of your own: ${c.alone}, on average.`,
      network && reward && `In a day: ${c.earns}, on average.`,
    ].filter(Boolean).join(" "));
  };
  // what was read out holds for the figures of that moment
  React.useEffect(() => say(""), [network, difficulty, reward]);
  const box = useDrawing({ dots, most }, (c, w, _h, css) => {
    const k = w / 620, mid = w / 2, edge = Math.min(mid - 8 * k, (mid - 30 * k - 27) / 0.814 - 16 * k);
    // the four discs share one scale, and the largest of them has to fit
    const step = Math.min(2.6 * k, edge / Math.sqrt(most || 1)), size = step * 1.46, out = step * Math.sqrt(dots);
    if (dots) {
      const glow = c.createRadialGradient(mid, mid, out * 0.2, mid, mid, out * 1.25);
      glow.addColorStop(0, "rgba(255, 120, 40, .20)"); glow.addColorStop(1, "rgba(255, 120, 40, 0)");
      c.fillStyle = glow; c.fillRect(0, 0, w, w);
      const grain = document.createElement("canvas"), g = grain.getContext("2d")!;
      grain.width = grain.height = 24;
      const lit = g.createRadialGradient(9, 8, 1, 12, 12, 11);
      lit.addColorStop(0, "#FFE2C4"); lit.addColorStop(0.35, "#FF9D52"); lit.addColorStop(1, "#8A3208");
      g.fillStyle = lit; g.beginPath(); g.arc(12, 12, 11, 0, 6.3); g.fill();
      for (let i = 1; i <= dots; i++) {
        const a = i * 2.399963, r = step * Math.sqrt(i);
        c.globalAlpha = 0.55 + 0.45 * Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
        c.drawImage(grain, mid + Math.cos(a) * r - size / 2, mid + Math.sin(a) * r - size / 2, size, size);
      }
    }
    const ink = css("--tx"), far = out + 16 * k, x = mid + 0.814 * far, y = mid - 0.581 * far;
    c.globalAlpha = 1; c.fillStyle = ink; c.beginPath(); c.arc(x, y, 1.7, 0, 6.3); c.fill();
    c.strokeStyle = ink; c.lineWidth = 1; c.globalAlpha = 0.6;
    c.beginPath(); c.arc(x, y, 8, 0, 6.3); c.stroke();
    c.beginPath(); c.moveTo(x + 6, y - 5); c.lineTo(x + 26 * k, y - 22 * k); c.stroke();
    txt(c, "you", x + 30 * k, y - 22 * k, ink, "left", `500 14px ${css("--sans")}`);
  });

  const system: Record<string, () => React.ReactNode> = {
    windows: () => (
      <>
        <div>
          <h3>Windows</h3>
          <p>Get the newest P2Pool and XMRig, unpack both into one folder, and put Monero’s programs into a folder named <code>Monero</code> inside it. Run XMRig once as administrator, so that it gets large memory pages.</p>
          <ul>
            <li>Before you unpack a file, compare its SHA-256 with the one on the page you got it from. In PowerShell, <code>Get-FileHash</code> shows yours.</li>
            <li>Windows may still block files from the internet. Open each program once, choose More info, then Run anyway, and close it again. If its firewall asks, choose Allow.</li>
            <li>Open a command prompt for each step in the folder with P2Pool in it. Typing <code>cmd</code> into its address bar does that.</li>
            <Works /><Paid /><Ports />
          </ul>
          <p className="src">{MONERO} · {P2POOL} · {XMRIG} · <Out href="https://github.com/SChernykh/p2pool#mining-on-windows">P2Pool’s own steps</Out></p>
        </div>
        <Term title="Command prompt" lines={[{ step: "1 · Your node" }, { c: C.winNode }, { step: "2 · P2Pool, once the node is synced" }, { c: C.winPool }, { step: "3 · The miner" }, { c: C.winMiner }]} />
      </>
    ),
    linux: () => (
      <>
        <div>
          <h3>Linux</h3>
          <p>Get Monero, P2Pool and XMRig, and start each one in its own folder. All three want large memory pages, so set them aside first.</p>
          <ul>
            <li>Before you unpack a file, compare its SHA-256 with the one on the page you got it from. <code>sha256sum</code> shows yours.</li>
            <li>P2Pool’s first sync should take {F.firstSync.says}. With less than {F.upload.says} of upload, use <code>--out-peers 8 --in-peers 16</code>.</li>
            <Works /><Paid /><Ports />
          </ul>
          <Src of={{ firstSync: F.firstSync, upload: F.upload }}>{MONERO} · {P2POOL} · {XMRIG} · </Src>
        </div>
        <Term title="Terminal" lines={[{ step: "1 · Large pages for all three" }, { c: C.pages }, { step: "2 · Your node" }, { c: C.node }, { step: "3 · P2Pool, once the node is synced" }, { c: C.pool }, { step: "4 · The miner" }, { c: C.miner }, { step: "5 · A quiet answer here is a good one" }, { c: C.log }]} />
      </>
    ),
    macos: () => (
      <>
        <div>
          <h3>macOS</h3>
          <p>Monero and XMRig come ready-made. P2Pool is built from source here, in a few commands. Start each one in its own folder.</p>
          <ul>
            <li>If P2Pool’s newest release has a file for your Mac, take that instead, compare its SHA-256 too, and go on with step 5.</li>
            <li>{F.unsigned.says}. What you can compare is the commit: step 3 has to print the newest one on its own list.</li>
            <li>Before you unpack a file, compare its SHA-256 with the one on the page you got it from. <code>shasum -a 256</code> shows yours.</li>
            <li>macOS may still block a program from the internet. If its SHA-256 was right, go to System Settings, Privacy & Security, and choose Open Anyway.</li>
            <li>A laptop gets hot and loud. Give XMRig fewer threads if the fans bother you.</li>
            <Works /><Paid /><Ports />
          </ul>
          <Src of={{ unsigned: F.unsigned }}>{MONERO} · {P2POOL} · {XMRIG} · </Src>
        </div>
        <Term title="Terminal" lines={[{ step: "1 · What the build needs" }, { c: C.macNeeds }, { step: "2 · Get P2Pool" }, { c: C.macGet }, { step: "3 · See which commit you have" }, { c: C.macCheck }, { step: "4 · Build it" }, { c: C.macBuild }, { step: "5 · Your node" }, { c: C.node }, { step: "6 · P2Pool, once the node is synced" }, { c: C.pool }, { step: "7 · The miner" }, { c: C.miner }]} />
      </>
    ),
    android: () => (
      <>
        <div>
          <h3>Android</h3>
          <p>To take part, not to earn. The phone must be 64-bit. Install Termux {F.termux.says}, and don’t mix the two.</p>
          <ul>
            <li>Full load means heat, and heat ages a battery. Mine on a charger, somewhere cool, for short stretches.</li>
            <li>Go on after step 3 only if it says <b>Good signature</b> with the key <code className="key">{F.key.says}</code>.</li>
            <li>In place of <code>192.168.1.10</code> goes the address of the computer that runs your P2Pool.</li>
            <Works />
            <li>The address in the P2Pool line on that computer is the one that gets paid.</li>
          </ul>
          <Src of={{ termux: F.termux, key: F.key }} />
        </div>
        <Term title="Termux" lines={[{ step: "1 · What the build needs" }, { c: C.phoneNeeds }, { step: "2 · Get the miner" }, { c: C.phoneGet }, { step: "3 · Check who signed it" }, { c: C.phoneCheck }, { step: "4 · Build it" }, { c: C.phoneBuild }, { step: "5 · Point it at a P2Pool you run at home" }, { c: C.phoneMiner }]} />
      </>
    ),
  };

  return (
    <div className="wrap">
      <Src className="needs" of={{ memory: F.memory, light: F.light, cache: F.cache }}>Memory and cache: </Src>

      <section className="b two dr">
        <div>
          <h2 className="t">You <em>and the rest of them</em></h2>
          <p className="mut lead">One grain is 1,000 computers like the one you pick. All of them together are as fast as the network is now.</p>
          <div className="seg cpus" role="group" aria-label="Your processor">
            {CPUS.map((c, k) => <button key={c.name} type="button" aria-pressed={pick === k} onClick={() => choose(k)}>{c.name}</button>)}
          </div>
          <dl className="nums">
            <div><dt>The network equals</dt><dd className="big" data-live="equals">{you.many}</dd><dd>of the {you.name}</dd></div>
            <div><dt>A block of your own</dt><dd className="big" data-live="wait">{you.alone}</dd><dd>on average, mining alone</dd></div>
            <div><dt>What it earns in a day</dt><dd className="big" data-live="earns">{you.earns}</dd><dd>on average, before the power bill</dd><dd>At today’s price: <b data-live="worth">{you.worth}</b></dd></div>
          </dl>
          <p className="sr-only" role="status">{said}</p>
          <p className="src">Speeds from <Out href={F.speeds.link} data-fact="speeds">{F.speeds.of}</Out> · the rest from the live feed</p>
        </div>
        <div className="crowd" ref={box} role="img" aria-label={dots ? "A disc of grains, one for each thousand computers, and one small dot beside it that is you" : "One small dot that is you. How large the network is hasn’t come through."} />
      </section>

      <section className="b">
        <div className="sh">
          <div><h2 className="t">Three ways <em>to point it</em></h2><p>They are not the same for the network. The steps below all go to P2Pool.</p></div>
          <Src of={{ pool: F.pool, alone: F.alone, p2pool: F.p2pool, sixHours: F.sixHours }}>Figures from </Src>
        </div>
        <div className="card three">
          <Photo id="mine-ways" scene={() => import("./ways")} alt="Three pictures. Many small lights feeding one large one, a single light beside its own tower, and a ball of equal lights joined to their neighbours." />
          <div>
            <div style={{ "--c": "#FF8A9A" } as React.CSSProperties}><h3>A hosted pool</h3><p>The easiest. You point a miner at someone’s server. They hold your unpaid coins and decide what you mine, and with enough miners they could attack the network.</p><dl><dt>Fee</dt><dd>0 to 3%</dd><dt>Paid from</dt><dd>0.001 to 0.01 XMR</dd></dl></div>
            <div style={{ "--c": "#FFB070" } as React.CSSProperties}><h3>Alone</h3><p>Your own node builds the block, so nobody else chooses anything. You are paid when you find one, and the silences in between are long.</p><dl><dt>Fee</dt><dd>none</dd><dt>Paid from</dt><dd>0.6 XMR</dd></dl></div>
            <div style={{ "--c": "#7CF0B4" } as React.CSSProperties}><h3>P2Pool <span className="chip on">Our pick</span></h3><p>A pool without an operator. It is a chain of its own beside Monero’s, and its blocks pay each miner directly. No one holds your coins.</p><dl><dt>Fee</dt><dd>none</dd><dt>Paid from</dt><dd>about 0.00027 XMR</dd></dl></div>
          </div>
        </div>
        <div className="duo">
          <p><b>The weak spot of P2Pool.</b> If it can’t find a block about every six hours, some of your shares go unpaid. Over time it evens out. That is no promise for your week.</p>
          <p><b>Who found a block</b> can’t be read from the chain alone. <a href={R.LIVE_MEMPOOL}>The Mempool page</a> marks the pools that prove their blocks with a published key.</p>
        </div>
      </section>

      <section className="b" id="address">
        <div className="card warn">
          <span className="m">Before you paste an address</span>
          <h2 className="t">On P2Pool, <em>your address is public.</em></h2>
          <p>P2Pool’s chain is open to read, and it pays miners directly. So make a new wallet just for mining. Monero’s own privacy stays the same. What shows is that this address belongs to a miner, and what it was paid.</p>
          <p className="mut">Two more tips from its authors: mine from a separate user account with few rights, and use Tor or I2P if you need to.</p>
          <Src of={{ tips: F.tips }} />
        </div>
      </section>

      <section className="b">
        <div className="sh">
          <div>
            <h2 className="t">Start on <em>what you have</em></h2>
            <p>Windows, Linux and macOS get all three programs: your node, P2Pool, a miner. A phone gets the miner. Give each one a window of its own, and put the address of a wallet made just for mining, the kind that starts with 4, in place of <code>YOUR_WALLET_ADDRESS</code>.</p>
            <p>Your node comes first. It fetches the whole chain{bytes ? <>, about <b data-live="chain">{Math.round(bytes / 1e9).toLocaleString("en-US")} GB</b> today</> : null}, and that can take <Out href={F.sync.link} data-fact="sync">{F.sync.says}</Out>. <a href={R.OPERATE_NODE}>Will it fit on your drive?</a> If not, add <code>--prune-blockchain</code> to the line that starts your node. P2Pool works with a pruned one too.</p>
          </div>
          <p className="news">
            {(["p2pool", "xmrig"] as const).map((id) => { const v = newest(id); return <span key={id} className="chip on" data-live={id}>{id === "xmrig" ? "XMRig" : "P2Pool"} {v ? `${v.value}, ${dmy(Date.parse(v.on), true)}` : "—"}</span>; })}
          </p>
        </div>
        <Ways label="Four systems" ways={SYSTEMS}>{(id) => system[id]()}</Ways>
        <p className="mut under">Running the node in Docker? Leave out <code>--no-zmq</code>, because P2Pool needs that channel. Open it to your own machine with <code>-p 127.0.0.1:18083:18083</code> before the image and <code>--zmq-pub=tcp://0.0.0.0:18083</code> after it, and give P2Pool <code>--rpc-port 18089</code>. More ways to run a node stand under <a href={R.OPERATE_NODE}>Node</a>. On Umbrel, <a href={F.superbrain.link} data-fact="superbrain">{F.superbrain.of}</a> brings {F.superbrain.says}.</p>
      </section>

      <section className="b two">
        <div>
          <h2 className="t">Always something <em>to mine for</em></h2>
          <p className="mut half">Every block pays 0.6 XMR and its fees, with no end date. That half is written into the protocol.</p>
          <p className="mut half">The other half is a choice the network keeps making: that RandomX stays kind to processors. It has done so since {F.since.says}, after {F.reviews.says} that year.</p>
          <Src of={{ tail: F.tail, since: F.since, reviews: F.reviews }}><Out href="https://github.com/monero-project/research-lab/issues">Open research</Out> · </Src>
        </div>
        <div className="card pad">
          <span className="m hue">Good to know</span>
          <p>XMRig gives {F.donation.says} of your mining time to its authors, one minute in every hundred.</p>
          <p className="mut">An option can raise that. Turning it off takes a change in the source code.</p>
          <Src of={{ donation: F.donation }} />
        </div>
      </section>
    </div>
  );
}
