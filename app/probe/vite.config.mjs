/** Builds the probe into .perf/probe. verify-stage.mjs calls it, and nothing of it comes into dist. */
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Its pages stand at three addresses that the site has, because the router knows no others. */
const PAGES = { "/learn": "long", "/operate/node": "photo", "/about/terms": "flat" };

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  publicDir: "../public",
  plugins: [react(), {
    name: "probe-pages",
    enforce: "pre",
    // the site's own router, with these folders in place of those in src/v7
    transform: (code, id) => (id.endsWith("/src/v7/folders.ts") ? code.replace("./*/page.tsx", "../../probe/*/page.tsx") : null),
    generateBundle: { order: "post", handler(_, bundle) {
      for (const at in PAGES) this.emitFile({ type: "asset", fileName: `${at.slice(1)}/index.html`, source: bundle["index.html"].source });
      // The layout asks for the titles after a move. The site has them from prerender.mjs, and these pages have none.
      this.emitFile({ type: "asset", fileName: "heads/titles.json", source: "{}" });
    } },
  }],
  define: { __V7_AT__: JSON.stringify(PAGES) },
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
  build: { target: "es2022", outDir: "../.perf/probe", emptyOutDir: true, rollupOptions: { output: { chunkFileNames: "assets/[name]-[hash:8].js" } } },
});
