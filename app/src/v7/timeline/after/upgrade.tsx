/**
 * Where the next upgrade stands, as the site's server has it now. The hook brings the build's copy of all four parts of the
 * daily facts with it, and this page shows one line of one. So it comes after the page, which begins with that line alone.
 */
import * as React from "react";
import { useStanding } from "../../journey/standing";

type Fork = ReturnType<typeof useStanding>;

export default function Upgrade({ tell }: { readonly tell: (fork: Fork) => void }) {
  const fork = useStanding("fork");
  React.useEffect(() => tell(fork), [fork]);
  return null;
}
