/** The one part of the build's copy of the daily facts that this page begins with, as a module of its own: see after/upgrade.tsx. */
declare module "*/updates.json?fork" {
  import type { Facts } from "@/v7/standing";
  export const fork: Facts["fork"] | null;
}
