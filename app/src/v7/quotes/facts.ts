/**
 * The 28 lines, word for word, in the order of their days, and where each of them can be read. Then how many
 * messages the archive of the Nakamoto Institute has from each month.
 */
export type Drawer = "privacy" | "money" | "technique" | "people";

/** The name of a drawer, and the colour of its letters. */
export const DRAWERS: Readonly<Record<Drawer, readonly [name: string, hue: string]>> = {
  privacy: ["Privacy", "#B99BFF"],
  money: ["Money", "#FFC46B"],
  technique: ["Technique", "#7FC4FF"],
  people: ["Farewell and people", "#F5EFE6"],
};

export interface Quote {
  readonly day: string;
  readonly drawer: Drawer;
  readonly words: string;
  readonly where: string;
  readonly href: string;
  readonly note?: string;
}

export const QUOTES: readonly Quote[] = [
  { day: "2008-10-31", drawer: "money", words: "a system for electronic transactions without relying on trust", where: "The paper", href: "https://bitcoin.org/bitcoin.pdf" },
  { day: "2008-10-31", drawer: "technique", words: "they’ll generate the longest chain and outpace attackers", where: "The paper", href: "https://bitcoin.org/bitcoin.pdf" },
  { day: "2008-11-03", drawer: "technique", words: "diverting zombie farms to generating bitcoins instead", where: "Cryptography mailing list", href: "https://satoshi.nakamotoinstitute.org/emails/cryptography/3/" },
  { day: "2008-11-14", drawer: "people", words: "I’m better with code than with words though.", where: "Cryptography mailing list", href: "https://satoshi.nakamotoinstitute.org/emails/cryptography/12/" },
  { day: "2009-01-03", drawer: "money", words: "Chancellor on brink of second bailout for banks", where: "The first block", href: "https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp", note: "A headline of The Times, not Satoshi’s own words." },
  { day: "2009-01-16", drawer: "money", words: "It might make sense just to get some in case it catches on.", where: "Cryptography mailing list", href: "https://satoshi.nakamotoinstitute.org/emails/cryptography/17/" },
  { day: "2009-02-11", drawer: "money", words: "The root problem with conventional currency is all the trust that’s required", where: "P2P Foundation", href: "https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/" },
  { day: "2009-02-11", drawer: "money", words: "but they lend it out in waves of credit bubbles", where: "P2P Foundation", href: "https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/" },
  { day: "2009-02-11", drawer: "money", words: "money can be secure and transactions effortless", where: "P2P Foundation", href: "https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/" },
  { day: "2009-02-15", drawer: "money", words: "only the centrally controlled nature of those systems that doomed them", where: "P2P Foundation", href: "https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/2/" },
  { day: "2010-02-14", drawer: "money", words: "there will either be very large transaction volume or no volume", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/57/" },
  { day: "2010-02-14", drawer: "money", words: "the transaction fee will become the main compensation for nodes", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/57/" },
  { day: "2010-02-21", drawer: "money", words: "The price of any commodity tends to gravitate toward the production cost.", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/65/" },
  { day: "2010-06-14", drawer: "technique", words: "It can last several decades unless there’s some massive breakthrough attack.", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/119/" },
  { day: "2010-06-17", drawer: "technique", words: "the core design was set in stone for the rest of its lifetime", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/126/" },
  { day: "2010-06-21", drawer: "money", words: "Think of it as a donation to everyone.", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/131/", note: "On coins that are lost for good." },
  { day: "2010-07-29", drawer: "people", words: "I don’t have time to try to convince you, sorry.", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/287/" },
  { day: "2010-08-11", drawer: "privacy", words: "It doesn’t know what transactions or amounts they belong to.", where: "Bitcoin forum, “Not a suggestion”", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/342/", note: "On what the network would see." },
  { day: "2010-08-11", drawer: "privacy", words: "We’re trying to prove the absence of something", where: "Bitcoin forum, “Not a suggestion”", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/339/", note: "On why zero knowledge seemed out of reach." },
  { day: "2010-08-11", drawer: "technique", words: "if it had a kill switch that could be remote triggered, would you do it?", where: "Bitcoin forum, “Escrow”", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/340/" },
  { day: "2010-08-13", drawer: "privacy", words: "a way to generate additional blinded variations of a public key", where: "Bitcoin forum, “Not a suggestion”", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/", note: "Monero’s one-time addresses do this." },
  { day: "2010-08-13", drawer: "privacy", words: "something to be signed but not know who signed it", where: "Bitcoin forum, “Not a suggestion”", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/", note: "Monero’s ring signatures do this." },
  { day: "2010-12-05", drawer: "people", words: "the heat you would bring would likely destroy us at this stage", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/523/", note: "To WikiLeaks." },
  { day: "2010-12-11", drawer: "people", words: "the swarm is headed towards us", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/542/" },
  { day: "2010-12-11", drawer: "people", words: "It would have been nice to get this attention in any other context.", where: "Bitcoin forum", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/542/" },
  { day: "2010-12-12", drawer: "technique", words: "there are still more ways to attack than I can count", where: "Bitcoin forum, the last post", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/543/" },
  { day: "2011-04-23", drawer: "people", words: "I’ve moved on to other things.", where: "An email", href: "https://plan99.net/~mike/satoshi-emails/thread5.html" },
  { day: "2014-03-07", drawer: "people", words: "I am not Dorian Nakamoto.", where: "P2P Foundation", href: "https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/4/", note: "From the old account, after five years. Nobody knows who wrote it." },
];

/** The letter that lies in the light when the page opens. */
export const START = 21;

/** The day of Satoshi's last message there. The years of silence count from it. */
export const LAST = "2010-12-13";

/** Month, posts on a forum, emails. The one of 2014 came from the old account, and nobody knows who wrote it. */
export const MONTHS: readonly (readonly [month: string, posts: number, emails: number])[] = [
  ["2008-10", 0, 1], ["2008-11", 0, 14], ["2008-12", 0, 1], ["2009-01", 0, 8], ["2009-02", 3, 7], ["2009-03", 0, 1],
  ["2009-10", 0, 1], ["2009-11", 10, 0], ["2009-12", 13, 1], ["2010-01", 11, 0], ["2010-02", 48, 0], ["2010-03", 11, 0],
  ["2010-05", 16, 0], ["2010-06", 47, 0], ["2010-07", 144, 2], ["2010-08", 128, 1], ["2010-09", 38, 0], ["2010-10", 29, 0],
  ["2010-11", 22, 0], ["2010-12", 22, 2], ["2014-03", 1, 0],
];

/** How many of them are Satoshi's. */
export const MESSAGES = MONTHS.reduce((n, [month, posts, emails]) => (month > LAST ? n : n + posts + emails), 0);
