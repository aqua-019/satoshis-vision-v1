/**
 * landing/boot/gate.ts — whether Home opens with the boot. The page has to know before its first paint, and a script in the head of
 * index.html cannot import, so index.html holds a second copy of `bootWillRun`. verify-cbpending.mjs asks both for every set of answers
 * and compares. The names are those of the boot before this one, because every gate that opens Home switches it off by them.
 */
import { R } from "../../../scripts/routes.mjs";

/** The global by which a gate switches the boot off, and the value that does it. */
export const COLDBOOT_FLAG = "__XMR_COLDBOOT__";
export const COLDBOOT_OFF = "off";
/** Written into the session when Home is opened for the first time, whether its boot is seen to the end or not. */
export const BOOT_KEY = "xmrirish.coldboot";
/** On <html> from before the first paint until the page takes the boot over, and from then on until it is over. */
export const PENDING_CLASS = "cb-pending";
export const RUNNING_CLASS = "cb-boot";
/** When the first of the two was set, in the page's own time. */
export const T0_GLOBAL = "__xmriCbT0";
/** The canvas on which WebGL 2 was found. The boot, the orb and the doors draw on this one and ask for no other. */
export const CANVAS_GLOBAL = "__xmriCanvas";
/** A function of index.html that takes who is told when the reader ends the boot, or null for nobody. */
export const ENDS_GLOBAL = "__xmriBootEnds";
/** The page waits so long for the boot, in milliseconds, and no longer. landing.css shows the page at the same moment. */
export const PATIENCE_MS = 5000;

/** How the context is asked for. index.html asks with the same words. */
export const CONTEXT = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" } as const;

/** `address` is the path with its fragment: who asks for a place on the page is taken there and sees no boot. */
export function bootWillRun(flag: string | undefined, address: string, been: boolean, still: boolean, saves: boolean, gl: () => boolean): boolean {
  if (flag === COLDBOOT_OFF) return false;
  return address === R.HOME && !been && !still && !saves && gl();
}
