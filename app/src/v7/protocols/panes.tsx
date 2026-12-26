/** One example wallet, opened with each level of access that the facts name: what can be seen of it, and what stays hidden. */
import "./panes.css";
import { Swipe } from "./below";
import { css } from "./kit";
import type { Tier } from "./today";

type Sees = "makes" | "finds" | "receives" | "sees" | "spends";
/** What a level shows of the wallet, by what it can do. One that no picture fits stands with its words alone. */
function sees(t: Tier): Sees | null {
  const can = t.can.toLowerCase();
  if (/\bspend(ing)?\b/.test(can)) return "spends";
  if (/everything|balance/.test(can)) return "sees";
  if (/likely|pick out/.test(can)) return "finds";
  if (/incoming|amounts?/.test(can)) return "receives";
  return /address/.test(can) ? "makes" : null;
}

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

/** `makes`: how three addresses of such a wallet begin. */
export function Panes({ of, makes }: { of: readonly Tier[]; makes: readonly string[] }) {
  return (
    <Swipe label="What each level of access sees" className="levels"><ol className="panes" style={css({ "--n": of.length })}>
      {of.map((t, i) => {
        const as = sees(t);
        return (
          <li key={t.name} className="pane" style={css({ "--k": of.length > 1 ? i / (of.length - 1) : 1 })}>
            {as ? <Screen as={as} makes={makes} /> : null}
            <span className="m hue">Level {i + 1}</span><h3>{t.name}</h3><p>Can {t.can}.</p>{t.cannot ? <p className="no">Can’t {t.cannot}.</p> : null}
          </li>
        );
      })}
    </ol></Swipe>
  );
}
