/**
 * views/protocol-meta.ts — pure-data metadata for the protocol simulators.
 *
 * Deliberately imports NO React and NO @/protocols/* code: this file lives in
 * the main chunk, because the navigation reads names and ids from it. The old
 * simulators themselves are in views/protocols.tsx, and the new ones each in a
 * folder of v7/sim, and both are fetched when one of them is opened.
 *
 * The names, lines and groups are those of `SIM` and `SG` in
 * docs/v7-mockups/pages/src/learn/40-wall.js, and verify-p-simulators holds
 * them together.
 */

/** What a simulator is about: the four groups of the wall. */
export type ProtocolGroup =
  | "Privacy"
  | "Upgrades and ideas"
  | "The network"
  | "Money";

/**
 * `sub` is the line under a name. In PRIMITIVES and FUTURE the name is the
 * `kicker` and `label` says what it explains. In METAPHORS it is the other way
 * round. v7/sim/list.ts gives all of them one shape.
 */
export interface ProtocolMetaBase {
  id: string;
  label: string;
  kicker: string;
  tone: "acc" | "priv";
  sub: string;
  group: ProtocolGroup;
}

export const PROTOCOL_PRIMITIVES_META: ProtocolMetaBase[] = [
  { id: "decoy",     label: "Decoy selection",  kicker: "Time tide",         tone: "acc",  group: "Privacy",
    sub: "The wallet fishes 15 others out of the past." },
  { id: "dandelion", label: "Dandelion++",      kicker: "Botanical bloom",   tone: "priv", group: "Privacy",
    sub: "A payment grows a stem before it blooms." },
  { id: "viewtags",  label: "View tags",        kicker: "Lighthouse in fog", tone: "acc",  group: "Privacy",
    sub: "One byte tells a wallet what to skip." },
  { id: "ringct",    label: "RingCT",           kicker: "Assembly line",     tone: "acc",  group: "Privacy",
    sub: "An open amount goes in, a sealed one comes out." },
  { id: "stealth",   label: "One-time address", kicker: "Two-key chamber",   tone: "priv", group: "Privacy",
    sub: "Two keys meet and make a third." },
  { id: "fcmp",      label: "FCMP++",           kicker: "Murmuration",       tone: "priv", group: "Privacy",
    sub: "From a ring of 16 to the whole flock." },
];

/* ── Future protocols (v6.0.9) ────────────────────────────────────
   The first four are protocols /future/protocol writes about. Adding an id
   here is what un-gates that protocol's "RUN THE X SIMULATOR" button:
   pages/future/data.ts derives SIM_IDS from these arrays, and ProtocolDetail
   renders a disabled SIMULATOR PENDING affordance for anything absent. So the gate mechanism stays — it just has fewer members.
   ──────────────────────────────────────────────────────────────── */
export const PROTOCOL_FUTURE_META: ProtocolMetaBase[] = [
  { id: "seraphis",  label: "Seraphis",       kicker: "The new engine",    tone: "priv", group: "Upgrades and ideas",
    sub: "The design that FCMP++ grew out of." },
  { id: "jamtis",    label: "Jamtis",         kicker: "Address loom",      tone: "priv", group: "Upgrades and ideas",
    sub: "Weaves addresses with separate powers." },
  { id: "carrot",    label: "Carrot",         kicker: "The keyhole",       tone: "priv", group: "Upgrades and ideas",
    sub: "What each key can see." },
  { id: "cuprate",   label: "Cuprate",        kicker: "Twin engines",      tone: "acc",  group: "The network",
    sub: "Two programs, one set of rules." },
  { id: "stressnet", label: "Stress network", kicker: "Wind tunnel",       tone: "acc",  group: "The network",
    sub: "Blocks under a storm of payments." },
  { id: "ospead",    label: "OSPEAD",         kicker: "Camouflage tailor", tone: "acc",  group: "Money",
    sub: "Decoys cut to look like real spending." },
];

export const PROTOCOL_METAPHORS_META: ProtocolMetaBase[] = [
  { id: "hearth",     label: "Eternal hearth", kicker: "Tail emission",   tone: "acc",  group: "Money",
    sub: "A fire that is fed for ever." },
  { id: "metronome",  label: "Metronome",      kicker: "Block time",      tone: "acc",  group: "The network",
    sub: "A beat of two minutes, on average." },
  { id: "silo",       label: "Grain silo",     kicker: "New coins",       tone: "priv", group: "Money",
    sub: "A full silo, and one that keeps filling." },
  { id: "thermostat", label: "Thermostat",     kicker: "Difficulty",      tone: "acc",  group: "The network",
    sub: "Two needles looking for the target." },
  { id: "lighthouse", label: "Lighthouse",     kicker: "Hashrate",        tone: "acc",  group: "The network",
    sub: "The faster it turns, the more work there is." },
  { id: "auction",    label: "Auction",        kicker: "Fees",            tone: "acc",  group: "Money",
    sub: "Paddles go up when the room is full." },
  { id: "skyline",    label: "Skyline",        kicker: "Pools",           tone: "priv", group: "The network",
    sub: "Who builds the tallest tower." },
  { id: "bloodhound", label: "Bloodhound",     kicker: "Privacy attacks", tone: "priv", group: "Privacy",
    sub: "A hound that loses the scent." },
  { id: "balance",    label: "Balance",        kicker: "Hidden amounts",  tone: "priv", group: "Privacy",
    sub: "A sealed envelope on a scale." },
];

/** The groups as the wall shows them. Not a re-export of the arrays themselves — consumers
 *  that only need "every simulator id" (SIM_IDS) spread the arrays directly. */
export const PROTOCOL_GROUP_ORDER: readonly ProtocolGroup[] = [
  "Privacy",
  "Upgrades and ideas",
  "The network",
  "Money",
];
