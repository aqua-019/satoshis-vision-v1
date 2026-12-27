/**
 * pages/home/sections.ts — the six Main Home section cards, one per
 * `nav/ia.ts` section (Live · Monero · Learn · Future · Operate · About).
 *
 * Every count below is DERIVED from `IA`'s exported shape at module scope,
 * never a literal — the mockup's own numbers are wrong (it says 11 mempool
 * views where the repo ships 7, and 12 simulators where it ships 21) and a
 * hardcoded correction would only be right until the next simulator lands.
 *
 * That prose said "ships 6" until p2·7b, and the reason it was wrong is the
 * point of this file: the DERIVATION was right the whole time and rendered 6
 * because `IA` itself was wrong — `ia.ts` hand-copied six of the seven views.
 * This card is a consumer, not an authority, and it corrected itself the
 * moment ia.ts started deriving. Only the comment needed a human.
 *
 * ── THE FUTURE COUNT, AND A DERIVATION THAT WOULD HAVE SILENTLY READ 0 ──
 * This paragraph used to say `IA`'s public shape "does not expose a
 * protocols-vs-ecosystem split for the Future section", because both metas
 * wrote their paths as `${R.FUTURE}#${id}` and were indistinguishable from
 * outside. So the count below filtered on `p.includes("#")` and the card was
 * worded "protocols & ecosystem" to match what it could actually measure.
 *
 * p4·06 gave the five protocols a real `?p=` destination and deleted
 * ECOSYSTEM_META outright. THE FILTER STILL COMPILED AND STILL RAN — it just
 * matched nothing, so this card would have rendered "0 protocols & ecosystem"
 * on Main Home. Nothing reds: the number is derived, and a derivation that
 * has stopped matching is indistinguishable from a section that is empty.
 * Found by reading the derivation against the new URL shape, not by a gate.
 *
 * The filter is now `?p=`, and the split the old paragraph called impossible
 * is now free: every `?p=` leaf in the Future section IS a protocol. The card
 * says so.
 */

import { IA } from "@/nav/ia";
import { PROTOCOL_FUTURE_META, PROTOCOL_METAPHORS_META, PROTOCOL_PRIMITIVES_META } from "@/views/protocol-meta";
import { R } from "../../../scripts/routes.mjs";

const ALL_IA_COLS = IA.flatMap((s) => s.cols);

/** A simulator is no page of `IA`'s list, so they are counted where they are registered. */
const LEARN_SIMULATORS = [PROTOCOL_PRIMITIVES_META, PROTOCOL_FUTURE_META, PROTOCOL_METAPHORS_META].flat().length;

/** One Monero chapter leaf per tab in the Chapters column (excluding Market). */
const MONERO_CHAPTERS = (ALL_IA_COLS.find((c) => c.h === "Chapters")?.items ?? [])
  .filter((i) => i.p === R.MONERO || i.p.startsWith(`${R.MONERO}/`))
  .length;

/** Future protocol links carry `/future/protocol?p=`. */
const FUTURE_PROTOCOLS_N = ALL_IA_COLS
  .flatMap((c) => c.items)
  .filter((i) => i.p.includes("/future/protocol?p=")).length;

export interface HomeSection {
  to: string;
  title: string;
  meta: string;
  body: string;
  cta: string;
  color: string;
}

export const HOME_SECTIONS: HomeSection[] = [
  {
    to: R.LIVE_MEMPOOL,
    title: "Live",
    // V7-02: one mempool explorer, so the card names it rather than counting
    // views — the count it used to derive was the per-view nav column, which
    // went with the nine removed views.
    meta: "mempool explorer · network · markets",
    body: "The chain as it happens. One explorer for the pool of unconfirmed transactions and the blocks that clear it.",
    cta: "watch",
    color: "var(--tk-accent)",
  },
  {
    to: R.MONERO,
    title: "Monero",
    meta: `${MONERO_CHAPTERS} chapters`,
    body: "Origin, tech, legality, versus Bitcoin, the attacks, the bottom line.",
    cta: "read",
    color: "var(--g-50)",
  },
  {
    to: R.LEARN,
    title: "Learn",
    meta: `${LEARN_SIMULATORS} simulators · timeline · quotes`,
    // "privacy primitives" is load-bearing copy, not decoration. With
    // JavaScript off only the FIRST hero passage prerenders, and the rewrite's
    // first passage is Satoshi on group signatures — so the word naming what
    // this entire site is about had disappeared from the JS-off page, which is
    // the version a Tor visitor at Safest actually receives. The old hero
    // kicker ("a privacy network · since 2014") carried it and the rewrite
    // dropped it. verify-nojs caught the absence; this sentence is where it
    // belongs, because these three ARE the privacy primitives and naming them
    // as such tells the reader more than the list alone did.
    body: "Ring signatures, stealth addresses, Dandelion++ — the privacy primitives, run rather than read.",
    cta: "run",
    color: "var(--p-50)",
  },
  {
    to: R.FUTURE,
    title: "Future",
    meta: `${FUTURE_PROTOCOLS_N} protocols · roadmap · outlook`,
    body: "FCMP++ and what comes after it, with a betanet you can actually run.",
    cta: "roadmap",
    color: "var(--c-50)",
  },
  {
    to: R.OPERATE_NODE,
    title: "Operate",
    // p4·06 — these two metas are hand-written, not derived, and BOTH named a
    // leaf that moved in this release: "trusted peers" was advertised under
    // About while the leaf itself moved to Operate. A hand-written summary of
    // a section's contents is a claim about the IA, and this one was false the
    // moment the IA changed. Nothing gates it.
    meta: "run a node · mine · peers",
    body: "monerod in one command. Tor + I2P optional. Free seed peers.",
    cta: "start",
    color: "var(--y-50)",
  },
  {
    to: R.ABOUT_SOURCES,
    title: "About",
    meta: "sources · provenance · ethos",
    body: "Where every number on this site comes from, and what this site is for.",
    cta: "sources",
    color: "var(--ink-60)",
  },
];
