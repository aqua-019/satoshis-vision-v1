/**
 * updates/Curves.tsx — the change of the curves: how strong today's are and the proposed ones, what the larger ones cost, the pair
 * and the third beside it, and their figures in a fold. The sentences and the names of the curves are of the facts.
 */

import { Chips, More, Section, Table } from "./bits";
import type { Facts } from "./facts";
import { Named } from "./Named";
import { LINE, against, sizes } from "./strength";
import { useFacts } from "./useFacts";

export function Curves() {
  const facts = useFacts();
  const { compare, curves, curveText } = facts;
  return (
    <Section
      id="curves"
      title="The curve change"
      sub={
        <>
          <Named>{curveText.lede}</Named>
          <Chips at="curves" links={curveText.links} />
        </>
      }
    >
      <div className="u-card u-pad">
        <h3>Strength, in bits, against the {LINE}-bit line</h3>
        <p>What an attacker would have to do, counted as a power of two. Higher is stronger.</p>
        <Strengths of={facts} />
      </div>
      <div className="u-two">
        <div className="u-card u-pad">
          <h3>What it costs</h3>
          <p>
            Grey is today, cream is proposed. <Named>{curveText.cost}</Named>
          </p>
          <ul className="u-costs">
            {compare.map(({ name, today, next, values, links }, i) => (
              <li key={i}>
                {name}
                <Chips at={`cost-${i}`} links={links} />
                {[today, next].map((words, k) => (
                  <p key={k}>
                    <i style={{ width: `${(48 * values[k]) / (Math.max(...values) || 1)}%` }} />
                    <span className="u-sr">{k ? "Proposed: " : "Today: "}</span>
                    <span>{words}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </div>
        <div className="u-card u-pad">
          <h3>The three curves</h3>
          <p>
            <Named>{curveText.pair}</Named>
            <Chips at="curves-pair" links={curveText.links} />
          </p>
          <Three of={facts} />
        </div>
      </div>
      <More label="Show the curve parameters">
        <Table
          name="u-parameters"
          head={["What", "Value", "Used for, or why"]}
          rows={curves.map(({ name, value, text, links }, i) => [
            `${i}`,
            [
              name,
              value,
              <>
                <Named>{text}</Named>
                <Chips at={`curve-${i}`} links={links} />
              </>,
            ],
          ])}
        />
        {curveText.note && (
          <p className="u-note">
            <Named>{curveText.note}</Named>
            <Chips at="curves-note" links={curveText.links} />
          </p>
        )}
      </More>
    </Section>
  );
}

/** Each strength of today's curves, and under them those of the proposed ones, on one scale. */
function Strengths({ of: facts }: { of: Facts }) {
  const { today, next } = sizes(facts);
  const at = (bits: number) => ({ ["--at" as never]: Math.min(bits / 200, 1) });
  return (
    <div className="u-strengths">
      <ol aria-hidden="true">
        {[0, 50, 100, 150, 200].map((bits) => (
          <li key={bits} style={at(bits)}>
            {bits}
          </li>
        ))}
        <li style={at(LINE)}>{LINE}-bit line</li>
      </ol>
      {([["today", "today", today], ["next", "proposed", next]] as const).map(([when, word, size]) => (
        <div key={when}>
          <h4>
            {size && <b>{size}-bit</b>} {word}
          </h4>
          <ul>
            {facts.strength.map(({ id, name, note, links, [when]: bits }) => (
              <li key={id} data-of={id} data-holds={bits >= LINE || undefined} style={at(bits)}>
                <i />
                <p>
                  {bits} · {name}
                  {id !== "known" && `, ${against(bits)} the line`}
                  {when === "today" && (
                    <>
                      <Chips at={`strength-of-${id}`} links={links} />
                      {note && (
                        <small>
                          <Named>{note}</Named>
                        </small>
                      )}
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** A curve of this kind, and the two that form a pair with the third beside them. What stands in it is read out of the facts, or is not there. */
function Three({ of: { curves, curveText } }: { of: Facts }) {
  const [one, other, third] = curveText.names;
  const value = (name: string) => curves.find((c) => c.name === name)?.value ?? "";
  const over = (name: string) => /over F_\w+/.exec(value(name))?.[0];
  const order = (name: string) => /order (\w+)/.exec(value(name))?.[1];
  return (
    <div className="u-three" aria-hidden="true">
      <svg viewBox="0 0 200 182" width="200" height="182">
        <path d="M6 82h190M96 6v152" />
        <path
          className="u-curve"
          d="M178.3 145c-12.8-17.5-24.9-32-36.1-39c-11.2-7.1-21.6-2.6-31.2 2.6c-9.6 5.1-18.4 10.1-26.4 13.3c-8.1 3.1-15.3 4.7-21.7 4.8c-6.4.1-12-1.1-16.8-3.5c-4.8-2.4-8.8-5.9-12-10.1c-3.2-4.2-5.6-9.1-7.2-14.4c-1.6-5.3-2.4-11-2.4-16.7c0-5.7.8-11.4 2.4-16.7c1.6-5.3 4-10.2 7.2-14.4c3.2-4.2 7.2-7.7 12-10.1c4.8-2.4 10.4-3.6 16.8-3.5c6.4.1 13.6 1.7 21.7 4.8c8 3.2 16.8 8.2 26.4 13.3c9.6 5.2 20 9.7 31.2 2.6c11.2-7 23.3-21.5 36.1-39"
        />
        <text x="6" y="176">
          {value(one).split(" over ")[0]}
        </text>
      </svg>
      <svg viewBox="0 0 240 182" width="240" height="182" textAnchor="middle">
        {[one, other].map((name, i) => (
          <g key={i} transform={`translate(${50 + 140 * i} 66)`}>
            <circle r="40" />
            <text className="u-name" y="-4">
              {name}
            </text>
            <text y="14">{over(name)}</text>
          </g>
        ))}
        <path className="u-to" d="M82 40c23-18 53-18 76 0m-9-1l9 1-1-9M158 92c-23 18-53 18-76 0m9 1l-9-1 1 9" />
        {[one, other].map((name, i) => (
          <text key={i} x="120" y={18 + 108 * i}>
            {order(name) && `has ${order(name)} points`}
          </text>
        ))}
        <rect x="10" y="142" width="220" height="34" rx="8" />
        <text className="u-name" x="120" y="163">
          {third}
          {over(third) && <tspan> {over(third)}</tspan>}
        </text>
      </svg>
    </div>
  );
}
