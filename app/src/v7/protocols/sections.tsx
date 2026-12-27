/** Below the picture of all five: a card for each, the road of the forks, and the steps to the next one. */
import * as React from "react";
import { camMat } from "@/stage/camera";
import { phases as copy } from "@/updates/snapshot/updates.json?phases";
import { Cards, Head, Links, Picture, Swipe } from "./below";
import { Checked, css } from "./kit";
import { CAM, road, type Kind } from "./lib/road";
import { capital, inWords, useFive, useForkAfter } from "./lib/today";
import { Way, useStages } from "./way";
import { phasesOf, useWhole, type Phase } from "./lib/whole";

/** The words of the five pages, for a reader without a script. Only the server has them. */
const Whole = import.meta.env.SSR ? React.lazy(() => import("./nojs")) : () => null;
/** Where a script runs they are one long text that nobody sees, and React leaves it alone. So it goes. */
const drop = (e: HTMLElement | null) => { if (e) e.textContent = ""; };

const COLOR = ["#7CF0B4", "#FFB070", "#C9B2FF", "rgba(245, 239, 230, .62)"], ORDER = ["first", "second", "third", "fourth", "fifth", "sixth"];

/** What each gate is to us. Where none is the next, those are behind us that are live. */
function kindsOf(phases: readonly Phase[]): Kind[] {
  const next = phases.findIndex((p) => p.next);
  return phases.map((p, i) => (p.next ? 1 : next < 0 ? /\blive\b/i.test(p.state) : i < next) ? (p.next ? 1 : 0) : /^v\d/i.test(p.fork) ? 2 : 3);
}
/** "third", "third and fourth", "third, fourth and fifth". */
const list = (words: readonly string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : words[0]);
/** What is said of the gates in a row: of those behind us, and of the next. */
function said(kinds: readonly Kind[], behind: (few: boolean) => string, next: string): string[] {
  const n = kinds.filter((k) => k === 0).length, at = kinds.indexOf(1);
  return [...(n ? [`the first ${n > 1 ? `${inWords(n)} ` : ""}${behind(n > 1)}`] : []), ...(at < 0 ? [] : [`the ${ORDER[at]} ${next}`])];
}
const sentence = (parts: readonly string[]) => (parts.length ? ` ${capital(parts.join(", "))}.` : "");

function Road() {
  const [ref, { value: phases, checkedAt }] = useWhole("phases", copy, phasesOf), fork = useForkAfter(checkedAt), n = phases?.length ?? 0;
  const kinds = React.useMemo(() => (phases ? kindsOf(phases) : []), [phases]), data = React.useMemo(() => (phases ? { gates: kinds } : null), [kinds]);
  const { feet } = road(n ? kinds : [0, 1]), M = camMat(CAM, 1328, 520), after = ORDER.filter((_, i) => kinds[i] > 1), sources = (phases ?? []).flatMap((p) => p.links.map((url, i) => ({ url, name: i ? undefined : p.fork })));
  if (!phases) return <section className="b" ref={ref}><Head title="The forks" em="on one road" text="The daily facts have nothing on them today." /></section>;
  return (
    <section className="b" ref={ref}>
      <Head title={`${capital(inWords(n))} gates`} em="on one road" side={sources.length ? <span className="src">Sources: <Links of={sources.map((s) => s.url)} names={sources.map((s) => s.name)} /></span> : null}
        text={`What Monero runs on after each of them.${sentence(said(kinds, (few) => (few ? "are behind us" : "one is behind us"), "is next"))}`} />
      <div className="card gates">
        <Swipe label="The road of the forks" className="days">
          <Picture id="ogates" scene={() => import("./gates")} data={data} alt={`${capital(inWords(n))} ring gates on a road of light.${sentence([...said(kinds, (few) => (few ? "are green and passed" : "is green and passed"), "glows orange"), ...(after.length ? [`the ${list(after)} ${after.length > 1 ? "are" : "is"} faint`] : [])])}`} />
        </Swipe>
        <ol style={css({ "--n": n })}>
          {phases.map((p, i) => {
            const [x, y] = M.proj(feet[i][0], feet[i][1] - 26, feet[i][2])!, state = (p.next && fork?.label) || p.state;
            return (
              <li key={i} style={css({ "--c": COLOR[kinds[i]], "--x": `${(x / 13.28).toFixed(2)}%`, "--y": `${(y / 13.28).toFixed(2)}%` })}>
                <span className="m">{state}</span><b>{p.fork}</b><p>{p.brings}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Steps() {
  const [ref, { value, checkedAt }] = useStages();
  return (
    <section className="b" ref={ref}>
      <Head title="Where the next one" em="stands" side={<Checked at={checkedAt} />} text={value ? null : "The daily facts have nothing on it today."} />
      <Way of={value} at={checkedAt} />
    </section>
  );
}

export default function Sections() {
  const five = useFive();
  return <><section className="b"><Head title="One at" em="a time" /><Cards five={five} /><noscript ref={drop}><Whole five={five} /></noscript></section><Road /><Steps /></>;
}
