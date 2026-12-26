/**
 * updates/Top.tsx — the first screen: what is going on in one line, that no date is set, and the upgrade in four stages beside a
 * moving model that plays through them.
 *
 * The four captions are of the facts, and so are the strengths the bar shows and what is said of the last stage. The other
 * sentences about the model are its own, and the figures in them are read out of the captions: where a caption has none, the model
 * names none.
 */

import * as React from "react";
import { readReducedMotion, useReducedMotion } from "@/design/useReducedMotion";
import { Chips } from "./bits";
import { LastCheck } from "./Fresh";
import { FIELDS, LABELS, Model, type Label, type Stage } from "./field";
import { SameRoom } from "./SameRoom";
import { useFacts } from "./useFacts";

/** The strength that is asked for, in bits. The bar is 200 bits long. */
const LINE = 128;
const share = (bits: number) => ({ width: `${bits / 2}%` });

const figure = (caption: { text: string } | undefined, at: RegExp) => Number(at.exec(caption?.text ?? "")?.[1]) || null;
const BITS = /(\d+)-bit curves/;
/** Two to the power of `n`. */
const power = (n: number) => `2${String(n).replace(/\d/g, (digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹".charAt(+digit))}`;

export function Top() {
  const facts = useFacts();
  const { head, fork, brief, strength, changes } = facts;
  const reduced = useReducedMotion();
  const [stage, setStage] = React.useState<Stage>(1);
  /** What the reader asked for. Until then the model moves, unless less motion is asked for on the whole. */
  const [asked, setAsked] = React.useState<boolean | null>(null);
  const [said, setSaid] = React.useState("");
  const playing = asked ?? !reduced;

  const model = React.useRef<Model | null>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const field = React.useRef<HTMLSpanElement>(null);
  const hop = React.useRef<HTMLSpanElement>(null);
  const labels = React.useRef({} as Record<Label, HTMLElement>);
  const bars = React.useRef<HTMLElement[]>([]);

  React.useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !field.current || !hop.current) return;
    const made = new Model({ ctx, labels: labels.current, field: field.current, hop: hop.current, bars: bars.current }, setStage);
    model.current = made;
    return () => {
      made.stop();
      model.current = null;
    };
  }, []);
  React.useEffect(() => {
    const less = readReducedMotion();
    model.current?.play(asked ?? !less, less);
  }, [asked, reduced]);

  const ring = figure(brief[0], /ring of (\d+)/);
  const today = figure(brief[0], BITS);
  const next = figure(brief[2], BITS);

  const larger = stage >= 3;
  const of = (id: string) => strength.find((s) => s.id === id);
  const known = of("known");
  const rumoured = of("rumoured");
  const bits = (s: { today: number; next: number }) => (larger ? s.next : s.today);
  const against = (n: number) => (n < LINE ? "under" : n > LINE ? "over" : "at");
  const holds = !!rumoured && bits(rumoured) >= LINE;

  const captions: Record<Stage, string> = {
    1: `Today a spend hides in a ring of ${ring ?? "outputs"}. One of them is the real one, and nobody can tell which.`,
    2: [
      known && `Known attacks leave about ${known.today} bits.`,
      rumoured &&
        `The rumoured attack would leave about ${rumoured.today}${rumoured.today < LINE ? ", under the line, so the key behind the real spend would take far less work to find" : ""}.`,
    ]
      .filter(Boolean)
      .join(" "),
    3: `${rumoured ? `On the ${next ? `${next}-bit` : "larger"} field the same attack would still leave about ${rumoured.next}. ` : ""}Rings stay until the fork.`,
    4: changes.find((c) => c.id === "ring")?.text ?? brief[3].text,
  };
  const words: Record<Label, string> = {
    start: "start",
    ring: `ring of ${ring ?? "outputs"}`,
    front: larger ? "lost, with room to spare" : "lost to the attack",
    real: holds && rumoured ? `the real spend: still about ${bits(rumoured)} bits to find` : "the real spend: far less work to find",
    old: "all of today's field",
    all: "every output",
  };

  const go = (to: Stage) => {
    setStage(to);
    setSaid(`Stage ${to}. ${captions[to]}`);
    model.current?.go(to);
  };

  return (
    <div className="u-top" id="status">
      <SameRoom facts={facts}>
        {/* a changed sentence is a new one, and not the old one moved: that is what the keys are for */}
        <h1 id="page-title" key={head.title.join("")}>{head.title.map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}</h1>
        <p className="u-verdict">
          <span className="u-mono">Fork date</span> <b>{fork.label}</b>{" "}
          <span key={fork.text}>
            {fork.text}
            <Chips at="fork" links={[fork.href]} />
          </span>
        </p>
        <ol className="u-brief" aria-label="The upgrade in four stages. The drawing plays through them; select one to jump to it.">
          {brief.map((b, i) => (
            <li key={i}>
              <button type="button" aria-pressed={stage === i + 1} onClick={() => go((i + 1) as Stage)}>
                <span>
                  <b>{b.title}</b> <span>{b.text}</span>
                </span>
                <i ref={(el) => void (el && (bars.current[i] = el))} />
              </button>
            </li>
          ))}
        </ol>
        <LastCheck />
      </SameRoom>

      <figure className="u-field" data-stage={stage}>
        <div className="u-canvas">
          <canvas ref={canvas} aria-hidden="true" />
          <div className="u-hud u-mono">
            <span ref={field}>Field of {FIELDS.today}</span>
            <span ref={hop}>Stage 1 of 4</span>
          </div>
          <div className="u-labels" aria-hidden="true">
            {LABELS.map((name) => (
              <span key={name} data-label={name} ref={(el) => void (el && (labels.current[name] = el))}>
                {words[name]}
              </span>
            ))}
          </div>
          <p className="u-still nojs-reveal" hidden>
            A script draws the model that stands here. The captions beside it say what it shows.
          </p>
        </div>
        <ul className="u-key" aria-label="What the marks mean">
          <li>
            <i className="u-k-hop" />
            <span>
              <b>Moving dot</b> a key being made, one hop at a time
            </span>
          </li>
          <li>
            <i className="u-k-start" />
            <span>
              <b>Start</b> where every key begins
            </span>
          </li>
          <li>
            <i className="u-k-ring" />
            <span>
              <b>Ring of {ring ?? "outputs"}</b> where a spend hides today
            </span>
          </li>
        </ul>
        <div className="u-gauge">
          <div className="u-bar">
            <span className="u-mono">{LINE}-bit line</span>
            {known && <i className="u-known" style={share(bits(known))} />}
            {known && rumoured && <i className="u-rumoured" data-holds={holds || undefined} data-on={stage > 1 || undefined} style={share(bits(stage > 1 ? rumoured : known))} />}
          </div>
          <dl>
            {known && (
              <div>
                <dt>
                  <i className="u-known" />
                  {known.name}
                  <Chips at="strength-known" links={known.links} />
                </dt>
                <dd>about {bits(known)} bits</dd>
              </div>
            )}
            {rumoured && (
              <div>
                <dt>
                  <i className="u-rumoured" data-holds={holds || undefined} />
                  {rumoured.name}
                  <Chips at="strength-rumoured" links={rumoured.links} />
                </dt>
                <dd>{stage > 1 ? `about ${bits(rumoured)} bits, ${against(bits(rumoured))} the line` : "not yet in the picture"}</dd>
              </div>
            )}
            <div>
              <dt>
                <i className="u-hides" />A spend hides among
              </dt>
              <dd>{stage === 4 ? "every output on the chain" : `a ring of ${ring ? `${ring} ` : ""}outputs`}</dd>
            </div>
          </dl>
        </div>
        <div className="u-ctl">
          <div role="group" aria-label="Field size">
            <button type="button" aria-pressed={!larger} onClick={() => larger && go(stage === 3 ? 2 : 1)}>
              {today && `${today}-bit `}today
            </button>
            <button type="button" aria-pressed={larger} onClick={() => larger || go(3)}>
              {next && `${next}-bit `}proposed
            </button>
          </div>
          <button type="button" onClick={() => setAsked(!playing)}>
            {playing ? "Pause" : "Play"}
          </button>
        </div>
        <p className="u-cap">{captions[stage]}</p>
        <MovingDot today={today} next={next} />
        <figcaption>
          <b className="u-mono">Model</b> Every dot is a point on y² = x³ − 3x + b over a field of {larger ? FIELDS.next : FIELDS.today} numbers.
          It is not a transaction and not live network data.{" "}
          {today && next && next > today
            ? `Monero's real fields have about ${power(today)} numbers today and about ${power(next)} in the proposal, which is ${power(next - today)} times as many.`
            : "Monero's real fields are far larger."}
        </figcaption>
        <p className="u-sr" role="status">
          {said}
        </p>
      </figure>
    </div>
  );
}

const MovingDot = React.memo(function MovingDot({ today, next }: { today: number | null; next: number | null }) {
  return (
    <details className="u-what">
      <summary>What is the moving dot?</summary>
      <div>
        <p>
          It is a key being made. The dot starts at the orange start point, and each hop adds the start point to itself once more, by the
          curve's own rule for adding points.
        </p>
        <ul>
          <li>
            <b>The number of hops is a private key.</b> It is just a count.
          </li>
          <li>
            <b>Where the dot lands is the matching public key.</b> Every output on Monero carries a point like that.
          </li>
          <li>
            <b>The trail is the last 18 hops.</b> It looks like it jumps at random, and that is the point: where it lands tells you almost
            nothing about how many hops it took.
          </li>
        </ul>
        <p>
          Hopping forward is easy. Working back from the landing point to the count is the hard problem that protects a spend, and it is
          what the rumoured attack would make easier.
        </p>
        <p>
          Here the dot visits every point and loops back to the start after 232 hops on the small field and 408 on the larger one.{" "}
          {today && next
            ? `On Monero's real curves the count runs to about ${power(today)} today and about ${power(next)} in the proposal.`
            : "On Monero's real curves the count runs far higher."}
        </p>
      </div>
    </details>
  );
});
