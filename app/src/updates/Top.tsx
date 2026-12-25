/**
 * updates/Top.tsx — the first screen: what is going on in one line, that no date is set, and as of when that was so.
 */

import { LastCheck } from "./Fresh";
import { useFacts } from "./useFacts";

export function Top() {
  const { head, fork } = useFacts();
  return (
    <div className="u-top" id="status">
      <h1 id="page-title">{head.title.map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}</h1>
      <p className="u-verdict">
        <span className="u-mono">Fork date</span> <b>{fork.label}</b> <span>{fork.text}</span>
      </p>
      <LastCheck />
    </div>
  );
}
