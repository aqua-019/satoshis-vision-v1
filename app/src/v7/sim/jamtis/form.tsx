/** Address loom shows what a Jamtis address is made of, and what each key of a wallet sees of it. Ported from docs/v7-mockups/pages/src/sims/50-jamtis.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { dotg, useDrawing } from "@/stage/draw";
import { rng } from "@/stage/geo";
import { stillOf } from "@/stage/stills";
import type { V3 } from "@/stage/types";
import { R } from "../../../../scripts/routes.mjs";
import { Frame, Label, useStill } from "../frame";
import { Btn, Part, nf } from "../parts";
import { State, now } from "../seraphis/now";
import { big, count } from "../seraphis/words";
import { card, sees } from "./keys";
import { COLOURS, LINE, TABLE, characters, mark, shape } from "./loom";
import { KeyTable, Which, useKeys } from "./table";

import.meta.glob("./stills/index.ts", { eager: true });

const colour = (i: number) => COLOURS[i % COLOURS.length];

export default function Jamtis() {
  const { facts, keys, at, pick } = useKeys("jamtis", 0), parts = facts?.parts ?? [], lengths = parts.map((p) => p.length), of = characters(lengths), n = of.length, id = mark(lengths);
  const [rows, weave] = React.useState(0), [news, tell] = React.useState(false), names = React.useRef<HTMLDivElement>(null);
  /** The card speaks of a new row until a key is picked. */
  const to = (i: number) => { tell(false); pick(i); };
  const many = keys.length ? big(count(keys.length, "key")) : "More than one key";
  const set = useStage(), still = useStill(), says = keys.length ? card(keys, at, facts?.state) : null, lv = keys.length ? sees(at, keys.length, 4) : 0, past = lv > 0 || rows > 0;
  React.useEffect(() => set({ lv, weave: rows }));
  /** Is the cloth of the picture this address? It is not while another one is still being built, and not on a still of another one. */
  const same = (at?: V3 | null) => at?.[0] === id, other = still && n > 0 && !same(stillOf("sim-jamtis")?.wide.places?.of);

  return (
    <Frame
      id="jamtis" scene={() => import("./scene")} data={{ parts: lengths, mark: id }} title={<>{many}, <em>one cloth.</em></>} wide={9} card={360} past={past}
      onFrame={(_, place) => { if (names.current) names.current.style.opacity = same(place("of")) ? "1" : "0"; }}
      over={
        <div ref={names} className="names">
          {parts.map((p, i) => <Label key={i} at={`p${i}`} x={i ? -0.5 : -1} y={-0.5}><b>{p.name}<span>{p.length}</span></b></Label>)}
        </div>
      }
      say={
        <>
          <b>{says?.head ?? "Each row is an address."}</b>
          <p>{says?.text ?? "A wallet makes as many as it likes, and only its keys show that they belong together."}{news ? <span className={still ? undefined : "sr-only"}> New row number {rows} is being woven.</span> : null}</p>
          {(still && past) || other ? <p>The picture stands still. It shows the cloth before any new row, to someone who sees no payment in it.{other ? " Its parts had other lengths." : ""}</p> : null}
        </>
      }
      score={says ? <>{says.score[0]}<b>{says.score[1]}</b>{says.score[2]}</> : null}
      dock={<><Which keys={keys} at={at} pick={to} /><Btn pri onClick={() => { weave((k) => k + 1); tell(true); }}>Weave another</Btn></>}
    >
      <Part
        title={<>{many}, <em>one wallet</em></>} side={<State of={facts} />}
        text={<>Whoever looks after a shop, a tax return or a wallet on a phone needs to see something, and not everything.{keys.length === 1 ? "" : " In Jamtis there is a key for each."}</>}
      >
        <KeyTable keys={keys} at={at} pick={to} table={TABLE} />
      </Part>
      <Part
        title={n ? <>{nf(n)} <em>{n === 1 ? "character" : "characters"}</em></> : <>What an address <em>is made of</em></>}
        text={<>{n ? "One grain for each. " : ""}{now(facts)} <a href={`${R.FUTURE_PROTOCOL}?p=jamtis`}>What the checksum is for →</a></>}
      >
        {n ? <Characters of={of} parts={parts.length} /> : null}
        {n ? (
          <div className="three parts">
            {parts.map((p, i) => <div key={i} style={{ "--part": colour(i) } as React.CSSProperties}><b className="fig">{nf(p.length)}</b><p><span>{p.name}:</span> {p.text}.</p></div>)}
          </div>
        ) : null}
      </Part>
    </Frame>
  );
}

/** The characters of an address one after the other, each in the colour of its part, and some brighter than others. */
function Characters({ of, parts }: { of: readonly number[]; parts: number }) {
  const box = useDrawing(of, (c, W) => {
    const line = innerWidth < 700 ? LINE.slim : LINE.wide, g = W / line, r = rng(77);
    of.forEach((k, i) => dotg(c, ((i % line) + 0.5) * g, (Math.floor(i / line) + 0.5) * g * 1.5, g * 0.36, colour(k), 0.35 + 0.65 * r()));
  });
  return <div ref={box} className="cv chars" role="img" aria-label={`A row of dots in ${count(parts, "colour")}, one for each character of an address.`} style={{ "--wide": shape(of.length, LINE.wide), "--slim": shape(of.length, LINE.slim) } as React.CSSProperties} />;
}
