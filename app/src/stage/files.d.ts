/** What the build adds for pages in folders: a picture as its address, and files found by a pattern. */
declare module "*.webp" {
  const address: string;
  export default address;
}
interface ImportMeta {
  readonly glob: import("vite/types/importGlob.d.ts").ImportGlobFunction;
}
