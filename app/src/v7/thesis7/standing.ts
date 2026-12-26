/**
 * Stands in for ../standing, which -54 brings: the same call, answered from the build's own copy alone.
 * Once that one is there, this file and parts.d.ts go, and the page asks "../standing".
 */
import { fork } from "@/updates/snapshot/updates.json?fork";
import { protocols } from "@/updates/snapshot/updates.json?protocols";

const PARTS = { fork, protocols };
export const useStanding = <P extends keyof typeof PARTS>(part: P): (typeof PARTS)[P] | null => PARTS[part];
