/** Goes to the place the address names. Where it stands in a closed fold, the fold is opened first. The browser goes there by
    itself only when the place is in the page from the start. */
export function toPlace(hash: string): void {
  const at = hash.length > 1 && hash === location.hash ? document.getElementById(hash.slice(1)) : null;
  if (!at?.closest(".tree")) return;
  let opened = false;
  for (let fold = at.closest("details"); fold; fold = fold.parentElement?.closest("details") ?? null) if (!fold.open) opened = fold.open = true;
  if (opened || !at.matches(":target")) at.scrollIntoView();
}
