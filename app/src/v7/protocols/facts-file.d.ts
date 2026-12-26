/**
 * One key of the facts file as a module of its own: `updates.json?phases`. Vite gives each key of a JSON file its own
 * export, so a page has only the keys that it names. What the check wrote is read like an answer: today.ts looks at its form.
 */
declare module "*?standing" {
  export const checkedAt: string;
  export const fork: unknown;
  export const protocols: unknown;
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
/** A sheet as text, for the part of the page that only the server builds. */
declare module "*.css?inline" {
  const sheet: string;
  export default sheet;
}
/** Whether this is the build for the server. */
interface ImportMetaEnv { readonly SSR: boolean }
