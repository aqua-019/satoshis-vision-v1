/** Below the picture: the address letter by letter, a wallet opened with each level of access, the view tag, and where it stands. */
import * as React from "react";
import { decisions } from "@/updates/snapshot/updates.json?decisions";
import { Decided, Head, Links, Others, Picture } from "../protocols/below";
import { Now } from "../protocols/now";
import { Panes } from "../protocols/panes";
import { decisionsOf, useWhole } from "../protocols/whole";
import { bytesIn, capital, figure, inWords, withCommas, type Five } from "../protocols/today";
import type { Lock } from "./lock";
import { AddressMap } from "./map";
import type { Play } from "./play";
import { lockOf, partsOf } from "./words";

const ABOUT = decisionsOf(["jamtis-instead-of-carrot", "key-images-get-their-own-tag", "address-tags-use-aes-192", "self-payment-check", "accounts-and-uuid-address-indices"]);

function Parts({ five, lock, play }: { five: Five; lock: Lock; play?: Play }) {
  const p = five.of.jamtis;
  if (!p || !lock.shown) return null;
  return (
    <section className="b">
      <Head title={<>All {lock.all},</>} em="part by part" side={<span className="chip model">Model, not a real address</span>}
        text={play ? "Tap any character behind the checksum. It changes, and the checksum with it." : "Change one character anywhere, and the checksum is another one."} />
      <AddressMap key={`${lock.from} ${lock.to} ${lock.shown} ${lock.all}`} parts={partsOf(p)} lock={lock} play={play} />
    </section>
  );
}

function Levels({ five }: { five: Five }) {
  const p = five.of.jamtis, n = p?.tiers.length ?? 0, s = n === 1 ? "" : "s";
  if (!p || !n) return null;
  return (
    <section className="b">
      <Head title={<>{capital(inWords(n))} level{s},</>} em={`${inWords(n)} view${s}`} text="One example wallet, opened with each level of access. You can hand out a lower one without handing out the coins."
        side={<span className="src"><Links of={figure(p, "tiers")?.links ?? p.links} /></span>} />
      <Panes of={p.tiers} makes={["xmr1m KCwPN", "xmr1m 7TqLe", "xmr1m Zu4Hd"]} />
    </section>
  );
}

function ViewTag({ five }: { five: Five }) {
  const tag = figure(five.of.jamtis, "view-tag"), n = bytesIn(tag?.value);
  // the picture has room for 65,536 dots; with a longer tag each of them is more than one output
  const all = n && n <= 4 ? 256 ** n : null, side = all ? Math.min(256, Math.sqrt(all)) : 0, each = all ? all / side ** 2 : 0;
  const field = React.useMemo(() => (side ? { side } : null), [side]), dot = each === 1 ? "one output" : `${withCommas(each)} outputs`;
  return (
    <section className="b">
      <div className="card tagc">
        <Picture id="jtag" scene={() => import("./tag")} data={field} alt={`A field of ${withCommas(side ** 2)} dots with a single one lit. One dot is ${dot}.`} />
        <div>
          <h2 className="t">{all ? <>One in {withCommas(all)} <em>looks like yours</em></> : <>A short tag <em>sorts them out</em></>}</h2>
          <p>Each output carries a short view tag{tag ? `, ${tag.value} long` : ""}. A wallet checks it first and skips everything that doesn’t match.</p>
          <p>{all ? `Of ${withCommas(all)} outputs that belong to others, about one matches by chance. Only that one gets a second, slower look.` : "Few of the outputs that belong to others match by chance. Only those get a second, slower look."}</p>
          {tag ? <p className="src">{all ? `One dot is ${dot} · ` : ""}{tag.note ? `${capital(tag.note)} · ` : ""}<Links of={tag.links} /></p> : null}
        </div>
      </div>
    </section>
  );
}

function Stands({ five }: { five: Five }) {
  const [ref, { value }] = useWhole("decisions", decisions, ABOUT);
  return <section className="b two" ref={ref}><Now id="jamtis" five={five} />{value ? <Decided of={value} /> : null}</section>;
}

/** `alone`: the words and the tables, without what needs a script, and without the way to the others. */
export default function Sections({ five, lock = lockOf(five.of.jamtis), play, alone }: { five: Five; lock?: Lock; play?: Play; alone?: boolean }) {
  return <><Parts five={five} lock={lock} play={play} /><Levels five={five} /><ViewTag five={five} /><Stands five={five} />{alone ? null : <Others five={five} but="jamtis" />}</>;
}
