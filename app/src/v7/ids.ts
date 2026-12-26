/**
 * Every page of V7 and its address, as docs/v7-mockups/pages/SHEETS.md names them.
 *
 * A page is the folder beside this file that has its id for a name. Where that folder is there, the
 * address shows it; where it is not, the old page stands. So nobody has to touch this file for a new
 * page. It stays one plain `id: "address",` to a line, because scripts and gates read it as text.
 */
export const ADDRESS = {
  network: "/live/network",
  markets: "/live/markets",
  overview: "/monero",
  origin: "/monero/origin",
  tech: "/monero/tech",
  legality: "/monero/legality",
  bitcoin: "/monero/comparison",
  attacks: "/monero/attacks",
  thesis7: "/monero/thesis",
  thesis: "/live/markets/thesis",
  bottom: "/monero/bottomline",
  journey: "/learn",
  timeline: "/learn/timeline",
  quotes: "/learn/quotes",
  simulators: "/learn/simulators",
  sim: "/learn/sim",
  protocols: "/future/protocol",
  fcmp: "/future/protocol?p=fcmp",
  jamtis: "/future/protocol?p=jamtis",
  seraphis: "/future/protocol?p=seraphis",
  carrot: "/future/protocol?p=carrot",
  cuprate: "/future/protocol?p=cuprate",
  node: "/operate/node",
  mine: "/operate/mine",
  superstress: "/operate/superstress",
  peers: "/operate/peers",
  sources: "/about/sources",
  mission: "/about/site",
  terms: "/about/terms",
  gap: "*",
} as const;
