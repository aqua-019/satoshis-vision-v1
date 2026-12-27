/** The links of a fact, as the three pages show them beside it. */
import * as React from "react";
import type { Fact } from "../facts";

export const Links = ({ of }: { of: Fact["links"] }) => <>{of.map(([name, href], i) => <React.Fragment key={href}>{i ? ", " : ""}<a href={href} rel="noopener noreferrer">{name}</a></React.Fragment>)}</>;
