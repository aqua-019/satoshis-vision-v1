/** The keyhole shows how much of a wallet each key of Carrot sees. Ported from docs/v7-mockups/pages/src/sims/55-carrot.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { Frame, Label, useStill } from "../frame";
import { card, sees } from "../jamtis/keys";
import { KeyTable, Which, useKeys } from "../jamtis/table";
import { Part } from "../parts";
import { Figures, State, now } from "../seraphis/now";
import { big, count } from "../seraphis/words";
import { TABLE } from "./table";

import.meta.glob("./stills/index.ts", { eager: true });

/** The key that it opens with, and what the still shows: what came in, and nothing else. */
const FIRST = 1;

export default function Carrot() {
  const { facts, keys, at, pick } = useKeys("carrot", FIRST), n = keys.length, lv = n ? sees(at, n, 3) : 1, says = n ? card(keys, at, facts?.state) : null, past = n > 0 && (at !== FIRST || Math.round(lv) !== 1);
  const set = useStage(), still = useStill(), came = React.useRef<HTMLDivElement>(null), went = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => set({ lv, at: n ? at : FIRST }));

  return (
    <Frame
      id="carrot" scene={() => import("./scene")} data={{ levels: n }} title={<>What each key <em>can see.</em></>} wide={9} card={360} past={past}
      onFrame={(_, place) => [came, went].forEach((e, i) => { if (e.current) e.current.style.opacity = String(Math.max(0, Math.min(1, (place("see")?.[0] ?? 1) - i))); })}
      over={<><div ref={came}><Label at="in" x={-0.5}>came in</Label></div><div ref={went}><Label at="change" x={-0.5}>your change</Label><Label at="spent" x={-0.5}>spent</Label></div></>}
      say={
        <>
          <b>{says?.head ?? "A key for each pair of eyes."}</b>
          <p>{says?.text ?? "The more a key may see, the wider the hole in the wall, and the more coins come to light."}</p>
          {still && past ? <p>The picture stands still. In it the coins that came in are lit, and the others are dark.</p> : null}
        </>
      }
      score={says ? <>{says.score[0]}<b>{says.score[1]}</b>{says.score[2]}</> : null}
      dock={<Which keys={keys} at={at} pick={pick} />}
    >
      <Part
        title={<>{n ? big(count(n, "key")) : "More than one key"}, <em>one wallet</em></>} side={<State of={facts} />}
        text={<>Today’s view key shows what came in and nothing that went out, so nobody can prove a balance with it. That is what {n > 1 ? "these levels" : "the levels of Carrot"} were made for.</>}
      >
        <KeyTable keys={keys} at={at} pick={pick} table={TABLE} />
      </Part>
      <Part title={<>Where it <em>stands</em></>} text={now(facts)}>
        <Figures of={facts} ids={["review", "addresses", "pull-request"]} />
      </Part>
    </Frame>
  );
}
