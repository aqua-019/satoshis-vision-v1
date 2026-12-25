/**
 * moneromempool/Given.tsx — everything the node gave about a transaction: a fold-out at the
 * end of its sheet (MM-6a, XMRIRISH-20261224-43).
 *
 * IT SENDS NOTHING. It shows the answer that the sheet was made from, and beside the ring's
 * offsets what the sheet has read of its members. None of it is made before it is opened,
 * because one transaction can have hundreds of keys. Of a long list the first sixteen stand
 * there, and a button shows the rest.
 *
 * The sheet's own rules hold here too: nothing says whose an image or a key is, and nothing
 * tells one member of a ring from another.
 */

import * as React from "react";
import { DASH, fI } from "./model";
import { rctWords } from "./insp";
import { fBack } from "./pics";
import { givenOf, textOf } from "./given";
import { RINGS_READ, plural, type Rings } from "./track";
import { Copy } from "./bits";
import { Note, Row, Rows } from "./Sheet";

const FIRST = 16;
const said = (n: number | null): string => (n === null ? DASH : fI(n));

/** The members of its rings, by input: the block of each, and how many blocks ago that was. Or why nobody can say. */
export type Members = { heights: Rings["heights"]; ages: readonly (readonly number[])[]; cut: boolean } | string;

/** What `children` makes of a long list's first sixteen, and the button for the rest. That goes with its press, so the first of the new ones takes the focus. */
function Long({ count, what, children }: { count: number; what: string; children: (shown: number, seventeenth: (i: number) => { ref?: React.Ref<never>; tabIndex?: number }) => React.ReactNode }) {
  const [shown, setShown] = React.useState(FIRST);
  const next = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    if (shown > FIRST) next.current?.focus({ preventScroll: true });
  }, [shown]);
  return (
    <>
      {children(shown, (i) => (i === FIRST ? { ref: next as React.Ref<never>, tabIndex: -1 } : {}))}
      {count > shown ? (
        <button type="button" className="mm-btn" data-mm-rest={what} onClick={() => setShown(Infinity)}>
          show the other {plural(count - shown, what)}
        </button>
      ) : null}
    </>
  );
}

const Everything = React.memo(function Everything({ raw, reward, old, members }: { raw: unknown; reward: boolean; old: boolean; members: Members }) {
  const g = React.useMemo(() => givenOf(raw), [raw]);
  const text = React.useMemo(() => textOf(raw), [raw]);
  // one line says of every button what became of it. `k`: the same words again are new ones
  const [news, setNews] = React.useState({ words: "", k: 0 });
  // what is said on the button itself has to fit there
  const told = { say: (words: string) => setNews((n) => ({ words, k: n.k + 1 })), refused: "refused" };
  const known = typeof members === "string" ? null : members;
  /** A long value and its button. `name`: for the button. */
  const hex = (value: string | null, name: string, what: string, head: React.ReactNode) => (
    <>
      <p className="mm-gk">
        <span>{head}</span>
        {value ? <Copy text={() => value} name={name} what={what} {...told} /> : null}
      </p>
      <p className="mm-gx" data-mm-g={name}>
        {value ?? DASH}
      </p>
    </>
  );
  return (
    <>
      <Rows>
        <Row k="g-version" label="version">
          {said(g.version)}
        </Row>
        <Row k="g-type" label="signature type">
          {said(g.type)}
          <Note>{g.type === 0 ? "no RingCT signature" : rctWords(g.type)}</Note>
        </Row>
        <Row k="g-bytes" label="bytes">
          {said(g.bytes)}
        </Row>
        <Row k="g-fee" label="fee">
          {said(g.fee)}
          <Note>piconero</Note>
        </Row>
        <Row k="g-lock" label="unlock_time">
          {said(g.lock)}
        </Row>
      </Rows>

      <h4>inputs · {fI(g.inputs.length)}</h4>
      {reward ? (
        <p>None: its coins are new.</p>
      ) : (
        <>
          <p>
            A ring&apos;s first offset is a place in a count of outputs, and each later one counts on from the one before. The outputs of RingCT share one count, and before it each amount
            had its own. No member stands out: which one is spent, the chain does not say.
          </p>
          <p data-mm-g="members">blocks and ages: {known === null ? (members as string) : known.cut ? `of the first ${fI(RINGS_READ)} inputs` : "read from the node"}</p>
        </>
      )}
      <Long count={g.inputs.length} what="input">
        {(shown, seventeenth) => (
          <ol data-mm-g="inputs">
            {g.inputs.slice(0, shown).map(({ image, size, offsets }, i) => (
              <li key={i} {...seventeenth(i)}>
                {hex(image, `image-${i + 1}`, `key image ${fI(i + 1)}`, `${fI(i + 1)} · key image`)}
                <p className="mm-gk">
                  <span data-mm-g={`size-${i + 1}`}>ring of {said(size)}</span>
                  {offsets.length ? <Copy text={() => offsets.join()} label="copy offsets" name={`offsets-${i + 1}`} what={`of ring ${fI(i + 1)}`} {...told} /> : null}
                </p>
                <Long count={offsets.length} what="member">
                  {(shown, seventeenth) => (
                    <table aria-label={`ring of input ${fI(i + 1)}`}>
                      <thead>
                        <tr>
                          <th scope="col">offset</th>
                          <th scope="col">block</th>
                          <th scope="col">age</th>
                        </tr>
                      </thead>
                      <tbody data-mm-g={`ring-${i + 1}`}>
                        {offsets.slice(0, shown).map((o, j) => {
                          const age = known?.ages[i]?.[j];
                          return (
                            <tr key={j} {...seventeenth(j)}>
                              <td>{fI(o)}</td>
                              <td>{age === undefined ? DASH : said(known?.heights[i][j] ?? null)}</td>
                              <td>{age === undefined ? DASH : fBack(age)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </Long>
              </li>
            ))}
          </ol>
        )}
      </Long>

      <h4>outputs · {fI(g.outputs.length)}</h4>
      {old ? <p>Their amounts are public, because it is from before RingCT. This site&apos;s server does not give them.</p> : null}
      <Long count={g.outputs.length} what="output">
        {(shown, seventeenth) => (
          <ol data-mm-g="outputs">
            {g.outputs.slice(0, shown).map(({ key, tag }, i) => (
              <li key={i} {...seventeenth(i)}>
                {hex(
                  key,
                  `key-${i + 1}`,
                  `one-time key ${fI(i + 1)}`,
                  <>
                    {fI(i + 1)} · one-time key · view tag <span data-mm-g={`tag-${i + 1}`}>{tag ?? DASH}</span>
                  </>,
                )}
              </li>
            ))}
          </ol>
        )}
      </Long>

      <h4>extra</h4>
      {hex(g.extra, "extra", "extra", <span data-mm-g="extra-bytes">{plural((g.extra?.length ?? 0) / 2, "byte")} in hex</span>)}

      <h4>the answer itself</h4>
      <p className="mm-gk">
        <span>as this site&apos;s server gave it</span>
        <Copy text={() => text} name="answer" what="the answer" {...told} />
      </p>
      <pre tabIndex={0} role="region" aria-label="the answer itself" data-mm-g="answer">
        {text}
      </pre>
      <span className="sr-only" role="status" data-mm-g="said">
        <span key={news.k}>{news.words}</span>
      </span>
    </>
  );
});

export function Given(props: React.ComponentProps<typeof Everything>) {
  const [open, setOpen] = React.useState(false);
  return (
    <details className="mm-asm mm-gv" data-mm-given="" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>everything the node gave</summary>
      {open ? <Everything {...props} /> : null}
    </details>
  );
}
