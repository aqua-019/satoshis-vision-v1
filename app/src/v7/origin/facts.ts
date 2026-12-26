/**
 * What stands fixed on Origin. Each fact has its day and the links that the page shows beside it; where
 * a thing goes on, the day is the one on which its page was read. verify-p-origin counts them.
 */
import type { Fact } from "../overview/facts";

const FORUM = "https://bitcointalk.org/index.php?topic=";
const PROJECT = "https://www.getmonero.org/";

export const FACTS = {
  /** Shown in March 2014, and said to run since July 2012. */
  shown: { day: "2014-03-12", links: [["its own thread", `${FORUM}512747.0`]] },
  /** Of 100 coins 82 were mined before that. */
  gone: { day: "2014-08", links: [["what others found", `${FORUM}740112.0`]] },
  /** thankful_for_today took Bytecoin's code for it. */
  announced: { day: "2014-04-09", links: [["the announcement", `${FORUM}563821.0`], ["where its code came from", `${PROJECT}library/Zero-to-Monero-2-0-0.pdf`]] },
  /** BitMonero becomes Monero. */
  name: { day: "2014-04-23", links: [["the new name", `${FORUM}563821.msg6362485#msg6362485`]] },
  /** What thankful_for_today wanted, and that the community did not. The seven took over "from the end of April". */
  split: { day: "2014-04", links: [["Monero’s own history", `${PROJECT}resources/about/`], ["the report of the seven", `${PROJECT}2015/01/05/monero-missive-2014-year-in-review.html`]] },
  seven: { day: "2015-01-05", links: [["the report that all seven signed", `${PROJECT}2015/01/05/monero-missive-2014-year-in-review.html`]] },
  /** David Latapie and eizh. Two others are new in it. */
  left: { day: "2016-02-10", links: [["the one in which two of them leave", `${PROJECT}2016/02/10/monero-missive-2015-year-in-review.html`]] },
  first: { day: "2012-12-12", links: [["the paper as it stood", "https://web.archive.org/web/20170709190317/https://cryptonote.org/whitepaper_v1.pdf"]] },
  second: { day: "2013-10-17", links: [["the paper, with notes by Monero’s researchers", `${PROJECT}resources/research-lab/pubs/whitepaper_annotated.pdf`]] },
  upgrades: { day: "2022-08-13", links: [["Monero’s table of upgrades", "https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades"]] },
  company: { day: "2026-12-26", links: [["the project’s answers", `${PROJECT}get-started/faq/`], ["its history", `${PROJECT}resources/about/`]] },
  pay: { day: "2026-12-26", links: [["the proposals", "https://ccs.getmonero.org/"]] },
  talk: { day: "2026-12-26", links: [["the meetings and their logs", "https://github.com/monero-project/meta/issues"]] },
  core: { day: "2026-12-26", links: [["what the project says", `${PROJECT}community/workgroups/`]] },
} as const satisfies Record<string, Fact>;

/** The first day and the ring of each upgrade as Monero's table has them. Of two that came a day apart it is the first. */
export const UPGRADES: readonly (readonly [day: string, name: string, what: string, ring: number])[] = [
  ["2016-03-22", "v2", "A ring of 3 or more. A block every two minutes.", 3],
  ["2016-09-21", "v3", "Mining rewards are split up.", 3],
  ["2017-01-05", "v4", "RingCT: amounts can be hidden.", 3],
  ["2017-04-15", "v5", "New rules for size and fees.", 3],
  ["2017-09-16", "v6", "Hidden amounts for everyone. A ring of 5 or more.", 5],
  ["2018-04-06", "v7", "New mining against special machines. A ring of 7 or more.", 7],
  ["2018-10-18", "v8, v9", "Bulletproofs: payments shrink. A ring of 11.", 11],
  ["2019-03-09", "v10, v11", "New mining again, and new rules for how blocks grow.", 11],
  ["2019-11-30", "v12", "RandomX: mining for ordinary processors.", 11],
  ["2020-10-17", "v13, v14", "CLSAG: smaller, faster signatures.", 11],
  ["2022-08-13", "v15, v16", "Bulletproofs+ and view tags. A ring of 16.", 16],
];
