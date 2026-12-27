/** The Eternal hearth shows the tail emission: a fire that gets a log with every block, 0.6 XMR each, for ever. Ported from docs/v7-mockups/pages/src/sims/92-hearth.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { dotg, lin, txt, useDrawing } from "@/stage/draw";
import { R } from "../../../../scripts/routes.mjs";
import { Frame, Label, useStill } from "../frame";
import { simAddress } from "../list";
import { Choice, Part, Slider, Source, axis, inkOf, nf } from "../parts";
import { rng } from "../random";
import { BLOCK, YEAR, million } from "./coins";
import { rule, years as fixed } from "./facts";
import { FEES, FLOOR, amount, card, columns, heap, readFees, which } from "./fire";
import { useCoins, useOnce } from "./live";

import.meta.glob("./stills/index.ts", { eager: true });

export default function Hearth() {
  const coins = useCoins(), fees = useOnce("/api/feeds?src=blockrecord", FEES, readFees), still = useStill(), set = useStage();
  const [{ after, fed }, put] = React.useState({ after: 0, fed: true });
  const says = card(coins, fees, after, fed), past = !fed || after > 0, { fig } = says;
  React.useEffect(() => set({ fed: +fed, heap: heap(coins.xmr, fed ? after : 0), years: after }));

  return (
    <Frame
      id="hearth" scene={() => import("./scene")} title={<>A fire that is <em>fed for ever.</em></>} wide={11} card={372} past={past} aloud={false}
      over={fed ? <Label at={[112, -250, 168]} x={-0.5}><i style={{ display: "block", font: "inherit", textAlign: "center", color: "#FFE1B0" }}>the next block<span>{BLOCK} XMR</span></i></Label> : null}
      say={
        <>
          <b>{says.head}</b>
          <p>{says.text}</p>
          {says.of ? <p>{says.of}</p> : null}
          {still && past ? <p>The picture stands still and shows the fire as it is now.</p> : null}
        </>
      }
      score={<>{fig[0]}<b>{fig[1]}</b>{fig[2]}<b>{fig[3]}</b>{fig[4]}</>}
      dock={
        <>
          <Slider label="Years from now" min={0} max={200} at={after} says={after ? `${after} ${after === 1 ? "year" : "years"}` : "now"} move={(to) => put({ after: to, fed: true })} />
          <Choice label="Is it fed" list={["Fed for ever", "Never fed again"]} at={+!fed} pick={(i) => put({ after, fed: i === 0 })} />
        </>
      }
    >
      <Part
        title={<>New coins, <em>year by year</em></>} side={<Source of={fixed}>The formula in the code</Source>}
        text={<>A grain is 25,000 XMR. In the first years they came fast. Since <a href={`${R.LIVE_MEMPOOL}?block=${FLOOR.height}`} aria-label={`${FLOOR.day}, block ${nf(FLOOR.height)}`}>{FLOOR.day}</a> it has been the same few every year.</>}
      >
        <Years now={coins.xmr} />
      </Part>
      <Part title={<>What the fire <em>is for</em></>} side={<Source of={rule}>The rule in the code</Source>}>
        <div className="three">
          <div>
            <b className="fig">{amount(fees.xmr)} XMR</b>
            <p>Without the new coins, a block would pay its miner only the fees. That is what they came to{fees.blocks > 1 ? " on average" : ""} in {which(fees)}, instead of {BLOCK} XMR and the fees.</p>
          </div>
          <div>
            <b className="fig">{nf(720 * BLOCK)} a day</b>
            <p>In 720 blocks. In a year it makes {nf(YEAR)} XMR, a smaller part of the whole each year.</p>
          </div>
          <div>
            <b>Embers go out</b>
            <p>Keys are lost, and their coins with them. If that goes on, the new ones in the end only take the place of the lost ones. <a href={simAddress("silo")}>Grain silo</a></p>
          </div>
        </div>
      </Part>
    </Frame>
  );
}

/** A grain for 25,000 XMR, a column for each year from 2014 to 2060. */
function Years({ now }: { now: number }) {
  const { of, year } = React.useMemo(() => columns(now), [now]);
  const box = useDrawing([of], (c, W, H, css) => {
    const base = H - 36, cw = W / of.length, r = rng(5), many = of.map((v) => Math.round(v / 25000)), font = "500 15px Geist", light = "#FFE1B0";
    let per = 1, g = cw;
    while ((of[0] / 25000 / per) * g > base - 44 && per < 30) { per++; g = (cw - 5) / per; }
    many.forEach((n, i) => {
      const is = 2014 + i <= year;
      for (let j = 0; j < n; j++) dotg(c, i * cw + ((j % per) + 0.5) * g + (r() - 0.5) * 0.8, base - 5 - (Math.floor(j / per) + 0.5) * g, Math.min(3.2, g * 0.42), is ? "#FFB45C" : light, is ? 0.5 + 0.5 * r() : 0.62 + 0.3 * r());
    });
    lin(c, 0, base, W, base, inkOf(css, 0.2));
    axis(c, base + 24, inkOf(css, 0.7), of.flatMap((_, i) => (i % (W < 700 ? 12 : 4) ? [] : [[String(2014 + i), (i + 0.42) * cw, i ? "center" : "left"] as const])));
    for (const i of [0, 4]) txt(c, million(of[i]), i * cw + (i ? 0 : 2), base - 5 - Math.ceil(many[i] / per) * g - 12, light, "left", font);
    if (W <= 700) return;
    const x = 8.42 * cw;
    lin(c, x, base - 30, x, 190, "rgba(255,196,107,.6)", [3, 4]);
    txt(c, `June 2022: from here on ${BLOCK} XMR a block`, x + 9, 202, light, "left", font);
    txt(c, "and so on, for ever", W - 6, base - 38, inkOf(css, 0.75), "right", font);
  });
  return <div ref={box} className="cv" role="img" style={{ height: 404 }} aria-label={`New coins for each year from 2014 to 2060: ${million(of[0])} in the first year, ${million(of[4])} in 2018, and since June 2022 the same ${nf(YEAR)} a year.`} />;
}
