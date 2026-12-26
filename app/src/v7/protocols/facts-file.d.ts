/**
 * One key of the facts file as a module of its own: `updates.json?protocols`. Vite gives each key of a JSON file its own
 * export, so a page has only the keys that it names. What the check wrote is read like an answer: today.ts looks at its form.
 */
declare module "*?protocols" {
  export const checkedAt: string;
  export const protocols: unknown;
}
declare module "*?fork" {
  export const fork: unknown;
}
declare module "*?phases" {
  export const phases: unknown;
}
declare module "*?stages" {
  export const stages: unknown;
}
declare module "*?decisions" {
  export const decisions: unknown;
}
declare module "*?changes" {
  export const changes: unknown;
}
