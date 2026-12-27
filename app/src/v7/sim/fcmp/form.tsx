/** Murmuration shows among how many a payment hides: today sixteen, with FCMP++ all of them. Ported from #fcmpsim in docs/v7-mockups/pages/src/sims. */
import * as React from "react";
import { useStage } from "@/stage";
import { dmy, useDrawing, type Draw } from "@/stage/draw";
import { useCheckedAt, useStanding } from "../../standing";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Part, nf } from "../parts";
import { GRAINS, RING, count, real as realOf } from "./flock";

import.meta.glob("./stills/index.ts", { eager: true });
/** The drawings below the stage are fetched when they are seen. */
const drawn = (what: "ring" | "flock"): Draw => (...on) => void import("./drawings").then((d) => d[what](...on), () => {});

const BIRDS = Array.from({ length: RING }, (_, k) => `b${k}`);
/** So long, in milliseconds, the one that was shown can be told from the others in the whole flock. */
const SEEN = 1800;
/** The figures of the upgrade, and what one is called that the daily facts do not have. */
const COSTS = Object.entries({ size: "Size of a payment", "size-next": "Its size later", verify: "Time to check it", fee: "Its fee" });

export default function Murmuration() {
  const [{ all, n, told, lit, shown, guess, tries, hits }, put] = React.useState({ all: false, n: 0, told: false, lit: false, shown: 0, guess: -9, tries: 0, hits: 0 });
  const set = useStage(), still = useStill(), real = realOf(n);
  React.useEffect(() => set({ all: +all, lit: +lit, guess, real: told ? real : -9 }));
  // in the whole flock it is lost again
  React.useEffect(() => {
    if (!all || !lit) return;
    const t = window.setTimeout(() => put((s) => ({ ...s, lit: false })), SEEN);
    return () => window.clearTimeout(t);
  }, [all, lit, shown]);

  const again = (all: boolean) => put((s) => ({ ...s, all, n: s.n + 1, told: false, lit: false, shown: 0, guess: -9 }));
  const tap = (k: number) => (told ? again(false) : put((s) => ({ ...s, told: true, lit: true, guess: k, tries: s.tries + 1, hits: s.hits + +(k === real) })));

  const fcmp = useStanding("protocols")?.find((p) => p.id === "fcmp"), day = useCheckedAt("protocols"), fork = useStanding("fork"), forkDay = useCheckedAt("fork");
  // both say when it comes, and the one that was looked up last counts
  const when = fcmp && !(fork && Date.parse(forkDay) > Date.parse(day)) ? fcmp.when : fork?.label.replace(/^No /, "no ") ?? "—";
  const coins = count(fcmp?.figures.find((f) => f.id === "set")?.note ?? ""), more = /^(more than|over|at least)$/.test(coins?.how ?? "");
  const share = coins ? `${coins.n % GRAINS ? "about " : ""}${nf(coins.n / GRAINS)}` : "";

  return (
    <Frame
      id="fcmp" scene={() => import("./scene")} title={<>Which bird <em>is you?</em></>} wide={9} past={all}
      over={
        <>
          {/* nothing can be picked in the whole flock. The buttons only hide, so that each is at its place when the ring is back */}
          {all ? <style>{".p-sim .spots { display: none }"}</style> : null}
          {lit && !(all && still) ? <Label at={BIRDS[real]} dx={still ? 28 : 20} dy={-9}><b style={{ font: "inherit", color: "#FFB27A" }}>this one</b></Label> : null}
        </>
      }
      spots={{ label: "The 16 birds", far: 42, find: all ? () => -9 : undefined, pick: tap, list: BIRDS.map((at, k) => ({ at, name: `Bird ${k + 1} of 16`, on: told && k === real })) }}
      say={
        <>
          <span className="sr-only">Payment {n + 1}{shown > 1 ? `, shown ${shown} times` : ""}. </span>
          {all ? (
            <>
              <b>{told ? "This one." : "Any of them."}</b>
              <p>{told ? "Even now that you know it, look away for a moment and it is gone. The proof only says that it is one of the flock." : "With FCMP++ a payment proves that its coin is somewhere on the chain. No others are picked, so there is nothing to pick them out by."}</p>
              {still ? <p>The picture stands still and shows the ring of 16.{told ? " In motion one bird of the flock lights up here, and is lost again." : ""}</p> : told ? <span className="sr-only">One bird of the flock lights up, and is lost again.</span> : null}
            </>
          ) : told ? (
            <>
              <b>{guess < 0 ? "This one." : guess === real ? "Right. That was luck." : "No. It was the orange one."}</b>
              <p>The signature proves that one of the 16 paid. It never says which, and that is all that a guesser gets from it.<span className="sr-only"> It was bird {real + 1}.</span></p>
            </>
          ) : <><b>One of these 16 paid.</b><p>Your wallet has tied your coin to fifteen others. Tap the bird that you think is real.</p></>}
        </>
      }
      score={all ? <>1 in {coins?.how ? `${coins.how} ` : ""}<b>{coins?.says ?? "—"}</b> · {when}</> : tries ? <><b>{nf(hits)}</b> right of <b>{nf(tries)}</b></> : <>Luck alone: <b>1 in 16</b></>}
      dock={
        <>
          <Choice label="How many could it be" list={["Today: a ring of 16", "With FCMP++: the whole flock"]} at={+all} pick={(i) => again(i === 1)} />
          <Btn onClick={() => put((s) => ({ ...s, told: true, lit: true, shown: s.shown + 1, guess: -9 }))}>Show me</Btn>
          <Btn onClick={() => again(all)}>Another payment</Btn>
        </>
      }
    >
      <Part title={<>A grain for each <em>that it could be</em></>} text="Whoever wants to know who paid has to guess one of these.">
        <div className="two3">
          <div>
            <div className="big3"><b>16</b><span>today: your coin and fifteen others that your wallet picked</span></div>
            <Ring />
          </div>
          <div>
            <div className="big3" style={{ flexWrap: "wrap" }}>
              <b style={{ fontSize: 46, lineHeight: 1, minWidth: 0, flex: "0 1 auto" }}>{coins ? (more ? "" : `${coins.how} `) + coins.says : "—"}</b>
              <span>{more ? "and more " : ""}with FCMP++: every coin on the chain{share ? `. One grain stands for ${share}` : ""}</span>
            </div>
            <Flock says={share ? `, each for ${share} coins.` : " for all the coins on the chain."} />
          </div>
        </div>
      </Part>
      <Part
        title={<>What it <em>costs</em></>} side={<span className="chip on">{fcmp?.state ?? "State: —"}</span>}
        text={`The proof is longer than a ring, and it takes more work to check. These figures are looked up again every day, the last time on ${dmy(Date.parse(day), true)}.`}
      >
        <div className="three" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))" }}>
          {COSTS.map(([id, name]) => {
            const f = fcmp?.figures.find((f) => f.id === id), note = f ? f.note : "not known at the moment";
            return (
              <div key={id}>
                <b className="fig">{f?.value ?? "—"}</b>
                <p><span style={{ color: "var(--tx)" }}>{f?.name ?? name}{note ? ":" : "."}</span> {note.replace(/[^.!?]$/, "$&.")}</p>
              </div>
            );
          })}
        </div>
      </Part>
    </Frame>
  );
}

function Ring() {
  const box = useDrawing(null, drawn("ring"));
  return <div ref={box} className="cv" style={{ aspectRatio: "100 / 42" }} role="img" aria-label="16 dots, and one of them is orange." />;
}

function Flock({ says }: { says: string }) {
  const box = useDrawing(null, drawn("flock"));
  return <div ref={box} className="cv" style={{ aspectRatio: "100 / 42" }} role="img" aria-label={`${nf(GRAINS)} dots${says}`} />;
}
