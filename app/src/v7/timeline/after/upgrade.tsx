/**
 * Where the next upgrade stands, and Jamtis beside it, as the site's server has it now. The hook brings the build's copy of all four
 * parts of the daily facts with it, and this page shows a line of two. So it comes after the page, which begins with those alone.
 */
import * as React from "react";
import { useStanding, type Facts } from "../../standing";
import { jamtisOf, type Jamtis } from "../shared/jamtis";

export default function Upgrade({ tell }: { readonly tell: (now: { fork: Facts["fork"] | null; jamtis: Jamtis }) => void }) {
  const fork = useStanding("fork"), protocols = useStanding("protocols");
  React.useEffect(() => tell({ fork, jamtis: jamtisOf(protocols) }), [fork, protocols]);
  return null;
}
