/** Lets the page answer its reader between two pieces of work. */
export const pause = (ms = 0): Promise<void> => new Promise((go) => setTimeout(go, ms));
