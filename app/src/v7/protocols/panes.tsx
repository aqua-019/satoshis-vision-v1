/** One example wallet, opened with each level of access that the facts name: what can be seen of it, and what stays hidden. */
import "./panes.css";
import * as React from "react";
import { Head, Links, Swipe } from "./below";
import { css } from "./kit";
import { sees, type Sees } from "./lib/sees";
import { capital, figure, inWords, type Protocol } from "./lib/today";

const Hid = () => <i className="hid" />;
const Row = ({ what, how, kind = "" }: { what: React.ReactNode; how: React.ReactNode; kind?: string }) => <li className={kind}><span>{what}</span><b>{how}</b></li>;

function Screen({ as, makes }: { as: Sees; makes: readonly string[] }) {
  const all = as === "sees" || as === "spends", finds = as === "finds", likely = finds ? "Likely yours" : "Received";
  return (
    <div className="scr" aria-hidden="true">
      <div className="bal"><span className="m">Balance</span><b>{all ? "0.849 XMR" : <Hid />}</b></div>
      <ul>
        {as === "makes" ? <>{makes.map((a, i) => <Row key={a} what={`Address ${i + 1}`} how={`${a}…`} />)}<Row what={<Hid />} how={<Hid />} /></> : <>
          <Row what={likely} how={finds ? <Hid /> : "+1.250"} kind="in" />
          <Row what={likely} how={finds ? <Hid /> : "+0.400"} kind="in" />
          {all ? <><Row what="Sent" how="−0.800" /><Row what="Change" how="+0.449" /></> : <><Row what={<Hid />} how={<Hid />} /><Row what={<Hid />} how={<Hid />} /></>}
        </>}
      </ul>
      <span className={as === "spends" ? "send on" : "send"}>{as === "spends" ? "Send" : "Can’t spend"}</span>
    </div>
  );
}

/** The section of them. `makes`: how three addresses of such a wallet begin. `spec`: what its source is called. */
export function Levels({ of: p, text, makes, spec }: { of?: Protocol; text: string; makes: readonly string[]; spec?: (url: string) => string | undefined }) {
  const tiers = p?.tiers ?? [], n = tiers.length, s = n === 1 ? "" : "s", from = figure(p, "tiers")?.links ?? p?.links ?? [];
  if (!n) return null;
  return (
    <section className="b">
      <Head title={<>{capital(inWords(n))} level{s},</>} em={`${inWords(n)} view${s}`} text={text} side={<span className="src"><Links of={from} name={from.length ? spec?.(from[0]) : undefined} /></span>} />
      <Swipe label="What each level of access sees" className="levels"><ol className="panes" style={css({ "--n": n })}>
        {tiers.map((t, i) => {
          const as = sees(t);
          return (
            <li key={t.name} className="pane" style={css({ "--k": n > 1 ? i / (n - 1) : 1 })}>
              {as ? <Screen as={as} makes={makes} /> : null}
              <span className="m hue">Level {i + 1}</span><h3>{t.name}</h3><p>Can {t.can}.</p>{t.cannot ? <p className="no">Can’t {t.cannot}.</p> : null}
            </li>
          );
        })}
      </ol></Swipe>
    </section>
  );
}
