/**
 * nav/simulators.ts: the simulators as the navigation names them.
 *
 * Each has two names in views/protocol-meta.ts: that of its picture, which is
 * its name here, and that of what it explains. The metaphors have them the
 * other way round.
 */

import {
  PROTOCOL_FUTURE_META,
  PROTOCOL_METAPHORS_META,
  PROTOCOL_PRIMITIVES_META,
} from "../views/protocol-meta.ts";

export const SIMULATORS: readonly { id: string; name: string; what: string }[] = [
  ...[...PROTOCOL_PRIMITIVES_META, ...PROTOCOL_FUTURE_META].map((x) => ({ id: x.id, name: x.kicker, what: x.label })),
  ...PROTOCOL_METAPHORS_META.map((x) => ({ id: x.id, name: x.label, what: x.kicker })),
];
