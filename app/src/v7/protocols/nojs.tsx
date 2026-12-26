/**
 * The five other pages, word for word, for a reader without a script. Their addresses have no file of their own: the server
 * answers with that of the page of all five, and a browser that runs no script shows nothing else. So they stand there, in
 * closed rows. Only the server builds this, inside <noscript>, and brings the sheets along that these words need.
 */
import * as React from "react";
import CarrotSections from "../carrot/sections";
import { words as carrot } from "../carrot/words";
import CuprateSections from "../cuprate/sections";
import { words as cuprate } from "../cuprate/words";
import FcmpSections from "../fcmp/sections";
import { words as fcmp } from "../fcmp/words";
import JamtisSections from "../jamtis/sections";
import { words as jamtis } from "../jamtis/words";
import SeraphisSections from "../seraphis/sections";
import { words as seraphis } from "../seraphis/words";
import carrotSheet from "../carrot/page.css?inline";
import cuprateSheet from "../cuprate/page.css?inline";
import fcmpSheet from "../fcmp/page.css?inline";
import jamtisSheet from "../jamtis/page.css?inline";
import seraphisSheet from "../seraphis/page.css?inline";
import sheet from "./nojs.css?inline";
import panes from "./panes.css?inline";
import { IDS, NAME, States, type Words } from "./kit";
import type { Five, Id } from "./lib/today";

// a picture of figures stands only beside its still, and here nothing is drawn
import.meta.glob("../{fcmp,jamtis,seraphis,carrot,cuprate}/stills/index.ts", { eager: true });

const PAGES: Record<Id, readonly [(five: Five) => Words, React.ComponentType<{ five: Five; alone?: boolean }>]> = {
  fcmp: [fcmp, FcmpSections], seraphis: [seraphis, SeraphisSections], jamtis: [jamtis, JamtisSections], carrot: [carrot, CarrotSections], cuprate: [cuprate, CuprateSections],
};
const SHEETS = [panes, fcmpSheet, seraphisSheet, jamtisSheet, carrotSheet, cuprateSheet, sheet].join("");

/** The names come from the stylesheet, by their labels: with them written out, the page would have more lines than with a script. */
export default function Whole({ five }: { five: Five }) {
  return (
    <div className="whole" role="group" aria-label="Without a script, the five pages open here">
      {/* the build's own sheets, as they are: written as a child, every ">" in them would be escaped */}
      <style dangerouslySetInnerHTML={{ __html: SHEETS }} />
      {IDS.map((id) => {
        const [words, Sections] = PAGES[id], w = words(five);
        return (
          <details key={id} className={`p-${id}`}>
            <summary aria-label={NAME[id]} />
            <h2 className="t">{w.title}</h2>
            <p className="lede">{w.lede}</p>
            <States of={five.of[id]} when />
            <div className="cards">{w.pins.map(([at, card]) => <div key={at} className="card pad">{card}</div>)}</div>
            <p className="says"><span className="chip model">Model</span>{w.says ? <span>{w.says}</span> : null}</p>
            <Sections five={five} alone />
          </details>
        );
      })}
    </div>
  );
}
