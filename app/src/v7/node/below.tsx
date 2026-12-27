/** Node, under the picture: the five ways, the drive, what a node asks for, Tor and I2P, and whether it is in step. */
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { Photo } from "@/stage";
import { dmy, dotg, useDrawing } from "@/stage/draw";
import { useStanding } from "../standing";
import { DRIVES, fit, n } from "./chain";
import { COMMANDS as C, type Command } from "./lists/commands";
import { FACTS as F } from "./lists/facts";
import { Out, Src, Term, Ways } from "./parts";

const WAYS = [
  { id: "docker", name: "Docker", sub: "a server or a home box" },
  { id: "app", name: "The app", sub: "Windows, macOS or Linux" },
  { id: "umbrel", name: "Umbrel", sub: "one click on a home server" },
  { id: "pi", name: "Raspberry Pi 5", sub: "quiet, on all day" },
  { id: "source", name: "From source", sub: "bare metal, nothing taken on trust" },
];

const month = (day: string) => new Date(day).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export default function Below() {
  const live = useMoneroLive(), chain = hasData(live.status.network);
  const blocks = chain && live.height > 0 ? live.height : null, bytes = chain && live.databaseSize > 0 ? live.databaseSize : null;
  const versions = useStanding("versions"), sizes = useStanding("sizes");
  const newest = versions?.find((v) => v.id === "monero"), umbrel = versions?.find((v) => v.id === "monero-node");
  // it ends up in a command, so nothing but a version gets there
  const version = newest && /^\d+(\.\d+){1,3}$/.test(newest.value) ? newest.value : null;

  /* the drive */
  const [pruned, setPruned] = React.useState(false), [drive, setDrive] = React.useState<keyof typeof DRIVES>(512);
  const full = bytes ? bytes / 1e9 : sizes?.full ?? null, takes = pruned ? sizes?.pruned ?? null : full;
  const has = takes === null ? null : fit(takes, drive), [cols] = DRIVES[drive], rows = Math.ceil(drive / cols);
  const grains = Math.round(takes ?? 0), box = useDrawing({ drive, pruned, grains }, (c, w, h, css) => {
    const px = w / cols, hue = pruned ? [150, 148, 62] : [26, 20, 92], empty = `rgba(${css("--ink")}, .16)`;
    for (let i = 0; i < drive; i++) {
      const x = ((i % cols) + 0.5) * px, y = h - (Math.floor(i / cols) + 0.5) * px, R = px * 0.36;
      if (i >= grains) { dotg(c, x, y, R * 0.42, empty); continue; }
      const L = 62 + 14 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1), g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R);
      g.addColorStop(0, `hsl(${hue[0]} 100% ${L + 16}%)`);
      g.addColorStop(1, `hsl(${hue[1]} ${hue[2]}% ${L - 22}%)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.2832); c.fill();
    }
  });
  const state = !has ? "—" : has.fits ? `${has.percent}% full` : "too small";

  const way: Record<string, () => React.ReactNode> = {
    docker: () => (
      <>
        <div>
          <h3>Docker</h3>
          <p>One container that keeps itself running. This one starts a pruned node. Leave out <code>--prune-blockchain</code> for the full chain.</p>
          <ul>
            <li>The image is kept by Seth For Privacy and built from Monero’s source. It is not an official one. <Out href="https://docs.sigstore.dev/cosign/system_config/installation/">Cosign</Out> tells you whether yours was really built there.</li>
            <li>Port 18089 stays on your own machine here. Docker opens ports past your firewall, so publish it only on purpose.</li>
            <li>Your node finds others by itself. If others should find yours too, publish port 18080 as well.</li>
          </ul>
          <Src of={{ image: F.image }} />
        </div>
        <Term title="Terminal" lines={[{ step: "1 · Check who built the image" }, { c: C.imageCheck }, { step: "2 · Start your node" }, { c: C.imageRun }, { step: "3 · Watch it sync" }, { c: C.imageLog }]} />
      </>
    ),
    app: () => (
      <>
        <div>
          <h3>The app</h3>
          <p>The official wallet brings its own node. Install it, pick <b>Simple mode (bootstrap)</b> or <b>Advanced mode</b>, and it starts to sync. A good first node.</p>
          <ul><li>Plain Simple mode uses other people’s nodes and never gets you one of your own.</li></ul>
          <p className="src"><Out href="https://www.getmonero.org/downloads/">Downloads</Out> · <Out href="https://www.getmonero.org/downloads/hashes.txt">Signed hashes</Out> · <Out href={F.key.link}>How to check them</Out></p>
        </div>
        <Term title="What to get" lines={[{ out: "Monero GUI from getmonero.org" }, { out: "Check the hash against the signed list before you open it" }]} />
      </>
    ),
    umbrel: () => (
      <>
        <div>
          <h3>Umbrel</h3>
          <p>Monero Node in the official app store, with a page of its own for peers, sync and the mempool.</p>
          <ul><li>Transactions you send go out over Tor. Blocks still sync over your normal connection.</li></ul>
          <Src of={{ umbrel: F.umbrel, umbrelSpace: F.umbrelSpace }} />
        </div>
        <Term title="App Store" lines={[{ out: <>Monero Node <b data-live="app">{umbrel?.value ?? "—"}</b>, by deverickapollo</> }, { out: <>It asks for {F.umbrelSpace.says} and warns that the first sync can take several days</> }]} />
      </>
    ),
    pi: () => (
      <>
        <div>
          <h3>Raspberry Pi 5</h3>
          <p>A quiet box that stays on all day. Put the chain on an external NVMe drive, not on the card.</p>
          <ul>
            <li>Go on only if the check says <b>Good signature</b> with the key <code>{F.key.says}</code>, and ends with the line of your file.</li>
            <li>In place of <code>{C.piRun.own}</code> goes the folder that <code>lsblk</code> lists under <code>MOUNTPOINTS</code> for your drive.</li>
            <li>Give an external drive enough power. Monero’s own notes name the setting for it.</li>
          </ul>
          <Src of={{ key: F.key, power: F.power }}><Out href="https://www.getmonero.org/downloads/">Downloads</Out> · </Src>
        </div>
        <Term title="Terminal, on the Pi" lines={[{ step: "1 · Get Monero, the list of hashes and its key" }, { c: C.piGet }, { c: C.piList }, { step: "2 · Check them" }, { c: C.piCheck }, { step: "3 · Start your node" }, { c: C.piOpen }, { c: C.piRun }]} />
      </>
    ),
    source: () => (
      <>
        <div>
          <h3>From source</h3>
          <p>Build it yourself. The notes name the packages that your system needs first.</p>
          <ul>
            <li>Go on after step 2 only if it says <b>Good signature</b> with the key <code>{F.signer.says}</code>. Now and then another maintainer signs. Then find that key in Monero’s own list first.</li>
            <li>Give each parallel job {F.jobs.says}, or lower the number.</li>
            <li>{version ? <>These lines build <b data-live="build">{version}</b>, the newest one.</> : <>Put the number of the newest version in the place of <code>VERSION</code>.</>}</li>
          </ul>
          <Src of={{ signer: F.signer, jobs: F.jobs }} />
        </div>
        <Term title="Terminal" lines={[{ step: "1 · Get the source" }, { c: C.sourceGet }, { step: "2 · Check who signed it" }, at(C.sourceCheck), { step: "3 · Build it" }, at(C.sourceTag), { c: C.sourceMake }, { step: "4 · Start your node" }, at(C.sourceRun)]} />
      </>
    ),
  };
  /** A command with the newest version in it, once that is known. */
  function at(c: Command & { own: string }) { return { c, run: version ? c.run.replace(c.own, version) : undefined }; }

  return (
    <div className="wrap">
      <Src className="years" of={{ years: F.years, twoMinutes: F.twoMinutes, randomx: F.randomx, ring16: F.ring16 }}>Blocks of each year, read from the chain: </Src>

      <section className="b" id="ways">
        <div className="sh">
          <div><h2 className="t">Five ways <em>in</em></h2><p>The first sync then runs on its own.</p></div>
          <span className="chip on" data-live="monero">Monero {newest ? `${newest.value}, ${dmy(Date.parse(newest.on), true)}` : "—"}</span>
        </div>
        <Ways label="Five ways to a node" ways={WAYS}>{(id) => way[id]()}</Ways>
      </section>

      <section className="b two dr">
        <div>
          <h2 className="t">Will it fit <em>on your drive?</em></h2>
          <p className="mut grain">One grain is one gigabyte.</p>
          <div className="seg" role="group" aria-label="Kind of node">
            {["Full", "Pruned"].map((name, k) => <button key={name} type="button" aria-pressed={pruned === !!k} onClick={() => setPruned(!!k)}>{name}</button>)}
          </div>
          <div className="seg" role="group" aria-label="Size of the drive">
            {([256, 512, 1000, 2000] as const).map((gb) => <button key={gb} type="button" aria-pressed={drive === gb} onClick={() => setDrive(gb)}>{gb < 1000 ? `${gb} GB` : `${gb / 1000} TB`}</button>)}
          </div>
          <div role="status">
            <p className="big" data-live="drive">{state}</p>
            <p className="mut">
              {!takes || !has ? <>The size of the chain hasn’t come through.</> : <>
                {pruned ? "A pruned chain" : "The whole chain"} takes about <b data-live="size">{n(takes)} GB</b>
                {!pruned && bytes ? ", read from the node behind this site." : `, as of ${month(sizes!.on)}.`}
                {pruned ? " The checks are the same." : ""}
                {has.fits ? <> That leaves <b>{n(has.left)} GB</b> on this drive.</> : <> It doesn’t fit on this drive.{!pruned && sizes && fit(sizes.pruned, drive).fits ? " A pruned node does." : ""}</>}
              </>}
            </p>
          </div>
          <Src of={{ pruned: F.pruned }}>Full and pruned: </Src>
        </div>
        <div className="drive"><div ref={box} role="img" aria-label={`A drive of ${drive < 1000 ? `${drive} GB` : `${drive / 1000} TB`}, a grain for each gigabyte: ${state === "—" ? "how much the chain takes isn’t known now" : state}`} style={{ aspectRatio: `${cols} / ${rows}` }} /></div>
      </section>

      <section className="b">
        <div className="sh"><div><h2 className="t">What it <em>asks for</em></h2></div></div>
        <ul className="ask">
          <li><span className="m">Memory</span><b>2 GB</b><p>at least. 4 GB is better.</p><Src of={{ memory: F.memory }} /></li>
          <li><span className="m">Traffic</span><b>100 GB a month</b><p>at least, on a line of 10 Mbps or more.</p><Src of={{ traffic: F.traffic }} /></li>
          <li><span className="m">First sync</span><b>{F.firstSync.says}</b><p>until it has caught up. Then it stays in step.</p><Src of={{ firstSync: F.firstSync }} /></li>
        </ul>
      </section>

      <section className="b">
        <div className="card tor">
          <Photo id="node-shell" scene={() => import("./shell")} alt="Your node inside three shells of light, its messages leaving through them to the network" />
          <div>
            <h2 className="t">Behind Tor <em>and I2P</em></h2>
            <p>The transactions you send leave through Tor or I2P, so the nodes that get them don’t see your address. Only those go that way. Blocks still sync over your normal connection.</p>
            <ol className="st">
              <li>Install <code>tor</code> and <code>i2pd</code>, and let them start with the system. The ports your node uses are open to your own machine only.</li>
              <li>Two lines in Tor’s own file give your node an onion address. Start Tor again and read it.</li>
              <li>Add three lines to <code>~/.bitmonero/bitmonero.conf</code>, with your own onion address. Make the folder and the file if they aren’t there.</li>
              <li>Stop your node in the folder of <code>monerod</code>, and start it as before. A second start alone changes nothing.</li>
              <li>Ask for your onion address through Tor. An empty reply is the right one: your node is there, and it is no website.</li>
            </ol>
          </div>
        </div>
        <div className="lines">
          <div>
            <Term title="/etc/tor/torrc" lines={[{ c: C.onionDir }, { c: C.onionPort }]} />
            <Term title="Terminal" lines={[{ c: C.onionStart }, { c: C.onionName }]} />
          </div>
          <div>
            <Term title="~/.bitmonero/bitmonero.conf" lines={[{ c: C.outTor }, { c: C.outI2p }, { c: C.inTor }]} />
            <Term title="Terminal" lines={[{ step: "Stop your node, and start it as before" }, { c: C.stop }, { step: "Then ask for its onion address" }, { c: C.onionAsk }]} />
          </div>
        </div>
        <p className="mut under">This is for a node that runs on the machine itself, as from source or on the Pi. If no other node can be reached that way, your transactions wait. Monero’s own notes still call it experimental.</p>
        <Src of={{ networks: F.networks }} />
      </section>

      <section className="b two">
        <div>
          <h2 className="t">Is it <em>in step?</em></h2>
          <p className="mut how">Ask it for its height. That is the number of blocks it holds, one more than the number of the newest one. It grows by one about every two minutes.</p>
          <p className="mut how">You need <code>curl</code> and <code>jq</code> for it. The app’s own node, and one that you start without options, answer on port 18081.</p>
          <p className="mut how">If nothing comes back, start your node once without <code>--detach</code>. It then says what is wrong.</p>
        </div>
        <Term title="Terminal" lines={[{ c: C.ask }, { out: <><b data-live="height">{blocks ?? "—"}</b><br />120<br />"mainnet"</> }]} />
      </section>
    </div>
  );
}
