/**
 * The one real payment that Overview and Tech show. Its id is public and stands in the page, but no
 * address of the site holds it: the mempool page takes it over in memory, as it does from ⌘K.
 */
import * as React from "react";
import { useViewTransitionNavigate } from "@/design/useViewTransitionNavigate";
import { wanted } from "@/routes/shell";
import { R } from "../../../../scripts/routes.mjs";

/** Read from the chain on 26 Dec 2026. `at` is the time that its block names. */
export const PAYMENT = {
  id: "08cef678e63e81960cd7569314bf268792411fc3bf429af7a2c786ea50207a3e",
  block: 3_836_454,
  at: "2026-12-26T14:18:36Z",
  size: 1_533,
  fee: 0.00049056,
  ring: 16,
} as const;

/** Without scripts that link could only lead to an empty mempool. So the whole id stands in its place. */
const BY_HAND = `<style>[data-opens]{display:none!important}</style><p class="src byhand">Open it in the mempool with scripts on, or look it up anywhere by its id: <b>${PAYMENT.id}</b></p>`;

export function OpenPayment({ className = "btn" }: { className?: string }) {
  const go = useViewTransitionNavigate();
  const open = (e: React.MouseEvent) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    wanted.what = { kind: "tx", id: PAYMENT.id };
    go(R.LIVE_MEMPOOL);
  };
  return (
    <>
      <a className={className} href={R.LIVE_MEMPOOL} onClick={open} data-no-vt="" data-opens="payment">Open it in the mempool</a>
      <noscript dangerouslySetInnerHTML={{ __html: BY_HAND }} />
    </>
  );
}
