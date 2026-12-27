/** What each of the four keys of today can do. It stands by itself, because the page needs it and the scene does not. */
import type { Table } from "../jamtis/keys";

export const TABLE: Table = {
  keys: ["Generate address", "View received", "View all", "Master"],
  does: [["Make addresses", 0], ["See what came in", 1], ["See what went out", 2], ["See the balance", 2], ["Spend", 3]],
};
