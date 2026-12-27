/**
 * The 21 simulators as the wall and every simulator list them: by group, and in a group as
 * views/protocol-meta.ts has them. There the name stands now in `kicker` and now in `label`; here
 * every one has the same shape. The page of a simulator is `sim`, and `?p=` says which.
 */
import { PROTOCOL_FUTURE_META, PROTOCOL_GROUP_ORDER, PROTOCOL_METAPHORS_META, PROTOCOL_PRIMITIVES_META, type ProtocolGroup } from "@/views/protocol-meta";
import { R } from "../../../scripts/routes.mjs";

export interface Sim {
  /** What `?p=` says, and the name of its folder. */
  id: string;
  name: string;
  /** What it explains. */
  what: string;
  line: string;
  group: ProtocolGroup;
  href: string;
}

/** The colour of a group, and a paler one that goes with it. */
export const HUES: Record<ProtocolGroup, [string, string]> = {
  "Privacy": ["#B99BFF", "#EDE4FF"],
  "Upgrades and ideas": ["#8CFFB8", "#DFFFEA"],
  "The network": ["#7FC4FF", "#DCEFFF"],
  "Money": ["#FFC46B", "#FFE9C4"],
};

export const simAddress = (id: string): string => `${R.LEARN_SIM}?p=${id}`;

const all: Sim[] = [
  ...[...PROTOCOL_PRIMITIVES_META, ...PROTOCOL_FUTURE_META].map((x) => ({ id: x.id, name: x.kicker, what: x.label, line: x.sub, group: x.group, href: simAddress(x.id) })),
  ...PROTOCOL_METAPHORS_META.map((x) => ({ id: x.id, name: x.label, what: x.kicker, line: x.sub, group: x.group, href: simAddress(x.id) })),
];

export const SIMS: readonly Sim[] = PROTOCOL_GROUP_ORDER.flatMap((g) => all.filter((x) => x.group === g));
