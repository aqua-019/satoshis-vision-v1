/**
 * landing/Ring.tsx — how a node checks a ring of sixteen, as a model: sixteen members one after the other, then four checks,
 * then it stands for a while and begins again. The static page and a reader who wants no motion see it done.
 */
import * as React from "react";
import { Provenance } from "@/design/provenance";
import { useElementActive, usePageActive } from "@/design/usePageActive";
import { useReducedMotion } from "@/design/useReducedMotion";
import { useStage } from "./boot/state";

const MEMBERS = 16;
const CHECKS = ["ring of 16 found on chain", "key image not seen before", "CLSAG signature valid", "Bulletproofs+ range valid"];
const STEP_MS = 240;
/** From here on all of it is checked, and it stands until the last step. */
const DONE = 23;
const STEPS = 34;

const SEATS = Array.from({ length: MEMBERS }, (_, i) => {
  const a = (i / MEMBERS) * Math.PI * 2 - Math.PI / 2;
  return { x: (150 + Math.cos(a) * 108).toFixed(2), y: (150 + Math.sin(a) * 108).toFixed(2) };
});

export const Ring = React.memo(function Ring() {
  const box = React.useRef<HTMLDivElement>(null);
  const looked = useElementActive(box);
  const open = usePageActive();
  const still = useReducedMotion();
  const { boots } = useStage();
  const [turn, setTurn] = React.useState(DONE);
  const runs = looked && open && !still && !boots;

  React.useEffect(() => {
    if (still) setTurn(DONE);
    if (!runs) return;
    const timer = setInterval(() => setTurn((t) => (t + 1) % STEPS), STEP_MS);
    return () => clearInterval(timer);
  }, [runs, still]);

  const step = Math.min(turn, DONE);
  const found = step >= MEMBERS;
  return (
    <div className="h-mod" ref={box} data-hm-ring={step}>
      <h2>
        Ring verification <Provenance source="model" />
      </h2>
      <div className="h-ringrow">
        <svg className="h-ring" viewBox="0 0 300 300" role="img" aria-label="A ring of sixteen members being checked, as a model">
          <circle cx="150" cy="150" r="108" fill="none" stroke="#2a251f" strokeWidth="2" />
          {SEATS.map(({ x, y }, i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="15"
              strokeWidth="3"
              fill={i < step ? "#7a330b" : "#15120f"}
              stroke={i === step - 1 && step <= MEMBERS ? "#fff1dc" : i < step ? "#ff6600" : "#3b342b"}
            />
          ))}
        </svg>
        <div className="h-ringread">
          <b>
            {Math.min(step, MEMBERS)} / {MEMBERS}
          </b>
          <span>
            <i className={found ? "h-off" : undefined}>members checked</i>
            <i className={found ? undefined : "h-off"}>one signed · which, hidden</i>
          </span>
          <ul className="h-checks">
            {CHECKS.map((check, i) => (
              <li key={check} className={step > MEMBERS + i || (i === 0 && found) ? "h-ok" : undefined}>
                {check}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="h-fine">
        One of sixteen signed; the check never learns which. <a href="#door-updates">After FCMP++</a> the ring is the whole chain.
      </p>
    </div>
  );
});
