/** One key of the facts' copy: the query makes it a module of its own, and the rest of the file stays out of the build. */
declare module "*?fork" {
  import type { Facts } from "@/updates/facts";
  export const fork: Facts["fork"];
}
