/** Address loom shows what a Jamtis address is made of, and what each key of a wallet sees of it. Ported from docs/v7-mockups/pages/src/sims/50-jamtis.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { dotg, useDrawing } from "@/stage/draw";
import { stillOf } from "@/stage/stills";
import type { V3 } from "@/stage/types";
import { R } from "../../../../scripts/routes.mjs";
import { Frame, Label, useStill } from "../frame";
import { Btn, Part, nf } from "../parts";
import { lcg } from "../random";
import { State, now } from "../seraphis/now";
import { big, count } from "../seraphis/words";
import { card, sees } from "./keys";
import { COLOURS, LINE, TABLE, mark, partOf, shape, total } from "./loom";
import { KeyTable, Which, useKeys } from "./table";

import.meta.glob("./stills/index.ts", { eager: true });

const colour = (i: number) => COLOURS[i % COLOURS.length];

export default function Jamtis() {
  const { facts, keys, at, pick } = useKeys("jamtis", 0), parts = facts?.parts ?? [], lengths = parts.map((p) => p.length), n = total(lengths);
  const [rows, weave] = React.useState(0), names = React.useRef<HTMLDivElement>(null);
  const set = useStage(), still = useStill(), says = keys.length ? card(keys, at, facts?.state) : null, lv = keys.length ? sees(at, keys.length, 4) : 0, past = lv > 0 || rows > 0;
  React.useEffect(() => set({ lv, weave: rows }));
  /** Is the cloth of the picture this address? It is not while another one is still being built, and not on a still of another one. */
  const same = (of?: V3 | null) => of?.[0] === mark(lengths), other = still && n > 0 && !same(stillOf("sim-jamtis")?.wide.places?.of);
  // in words: the figure of the facts is the same sum, and stands in where the parts are missing
  const long = n ? `${nf(n)} character${n === 1 ? "" : "s"}` : facts?.figures?.find((f) => f.id === "length")?.value, cut = long ? long.lastIndexOf(" ") + 1 : 0;

  return (
    <Frame
      id="jamtis" scene={() => import("./scene")} data={{ parts: lengths }} title={<>{keys.length ? big(count(keys.length, "key")) : "Many addresses"}, <em>one cloth.</em></>} wide={9} card={360} past={past}
      onFrame={(_, place) => { if (names.current) names.current.style.opacity = same(place("of")) ? "1" : "0"; }}
      over={
        <div ref={names} className="names">
          {parts.map((p, i) => <Label key={i} at={`p${i}`} x={i ? -0.5 : -1} y={-0.5}><b style={{ display: "block", font: "inherit", textAlign: i ? "center" : "right" }}>{p.name}<span>{p.length}</span></b></Label>)}
        </div>
      }
      say={
        <>
          <b>{says?.head ?? "Each row is an address."}</b>
          <p>{says?.text ?? "A wallet makes as many as it likes, and only its keys show that they belong together."}{rows ? <span className="sr-only"> New row number {rows} is being woven.</span> : null}</p>
          {(still && past) || other ? <p>The picture stands still. It shows the cloth before any new row, to someone who sees no payment in it.{other ? " The parts of that address had other lengths." : ""}</p> : null}
        </>
      }
      score={says ? <>{says.score[0]}<b>{says.score[1]}</b>{says.score[2]}</> : null}
      dock={<><Which keys={keys} at={at} pick={pick} /><Btn pri onClick={() => weave((k) => k + 1)}>Weave another</Btn></>}
    >
      <Part
        title={<>{keys.length ? big(count(keys.length, "key")) : "More than one key"}, <em>one wallet</em></>} side={<State of={facts} />}
        text={<>Whoever looks after a shop, a tax return or a wallet on a phone needs to see something, and not everything.{keys.length === 1 ? "" : " In Jamtis there is a key for each."}</>}
      >
        <KeyTable keys={keys} at={at} pick={pick} table={TABLE} />
      </Part>
      <Part
        title={long ? <>{long.slice(0, cut)}<em>{long.slice(cut)}</em></> : <>What an address <em>is made of</em></>}
        text={<>{n ? "One grain for each. " : ""}{now(facts)} <a href={`${R.FUTURE_PROTOCOL}?p=jamtis`}>Change one character and see what happens →</a></>}
      >
        {n ? <Characters lengths={lengths} /> : null}
        {n ? (
          <div className="three" style={{ marginTop: 30 }}>
            {parts.map((p, i) => <div key={i} style={{ borderColor: colour(i) }}><b className="fig" style={{ color: colour(i) }}>{nf(p.length)}</b><p><span style={{ color: "var(--tx)" }}>{p.name}:</span> {p.text}.</p></div>)}
          </div>
        ) : null}
      </Part>
    </Frame>
  );
}

/** The characters of an address one after the other, each in the colour of its part. */
function Characters({ lengths }: { lengths: readonly number[] }) {
  const n = total(lengths);
  const box = useDrawing(lengths, (c, W) => {
    const line = innerWidth < 700 ? LINE.slim : LINE.wide, g = W / line, r = lcg(77);
    for (let i = 0; i < n; i++) dotg(c, ((i % line) + 0.5) * g, (Math.floor(i / line) + 0.5) * g * 1.5, g * 0.36, colour(partOf(lengths, i)), 0.35 + 0.65 * r());
  });
  return <div ref={box} className="cv chars" role="img" aria-label={`A row of dots in ${count(lengths.length, "colour")}, one for each character of an address.`} style={{ "--wide": shape(n, LINE.wide), "--slim": shape(n, LINE.slim) } as React.CSSProperties} />;
}
