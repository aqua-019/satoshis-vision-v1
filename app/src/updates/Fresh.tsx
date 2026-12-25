/**
 * updates/Fresh.tsx — how fresh the facts are. The day and the time are of the facts. How long ago that was, and whether it is
 * late, is the browser's to say.
 */

import { useNow } from "./clock";
import { ago, dayAndTime, isLate } from "./dates";
import { useFacts } from "./useFacts";

export function LastCheck() {
  const checked = Date.parse(useFacts().checkedAt);
  const now = useNow();
  return (
    <p className="u-asof u-mono">
      Last check <b>{dayAndTime(checked)}</b>
      {now !== null && (
        <>
          {" · "}
          <span>{ago(checked, now)}</span>
          {isLate(checked, now) && (
            <>
              {" · "}
              <span className="u-late">the daily check is late</span>
            </>
          )}
        </>
      )}
    </p>
  );
}
