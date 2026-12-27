/**
 * FCMP++ as the daily facts have it: when it starts, and how large a payment like this one will be then.
 * It takes nothing from the files of the page, or the page would no longer be a chunk of its own.
 */
import { PAYMENT } from "../../overview/shared/payment";
import { useStanding } from "../../standing";

export default function Next() {
  const fork = useStanding("fork"), next = useStanding("protocols")?.find((p) => p.id === "fcmp");
  const sizes = next?.figures.filter((f) => f.id.startsWith("size")) ?? [];
  return (
    <dl className="then">
      <div><dt>Start</dt><dd data-live="start">{fork ? <a href={fork.href} rel="noopener noreferrer">{fork.label}</a> : "—"}</dd></div>
      <div><dt>The payment above</dt><dd>{PAYMENT.size.toLocaleString("en-US")} bytes</dd></div>
      {sizes.length ? sizes.map((f) => (
        <div key={f.id}><dt>{f.name}{f.note ? <small>{f.note}</small> : null}</dt><dd data-live="size">{f.links[0] ? <a href={f.links[0]} rel="noopener noreferrer">{f.value}</a> : f.value}</dd></div>
      )) : <div><dt>Size of such a payment then</dt><dd data-live="size">—</dd></div>}
    </dl>
  );
}
