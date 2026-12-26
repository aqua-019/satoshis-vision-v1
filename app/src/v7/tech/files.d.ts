/**
 * The build's own copy of the daily facts, for standing.ts. The query makes it a module of its own, of which only the keys that
 * are read come into the page. Without it the whole file would come, which is a chunk of the Updates page.
 */
declare module "*/updates.json?standing" {
  import type { Facts } from "@/v7/tech/late/standing";
  export const checkedAt: string;
  export const fork: Facts["fork"];
  export const protocols: Facts["protocols"];
  /** Not in every state of the file. */
  export const versions: Facts["versions"] | undefined;
  export const sizes: Facts["sizes"] | undefined;
}
