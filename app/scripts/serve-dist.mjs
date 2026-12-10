// serve-dist.mjs — serve dist/ the way Vercel does, for the gates.
//
// `vite preview` is an SPA server: it falls back to dist/index.html for any
// path without a file extension, which means it serves the "/" prerender for
// every route and makes the per-route files invisible. Vercel does the
// opposite — its filesystem lookup runs BEFORE rewrites, so dist/education/
// index.html wins at /education and the SPA catch-all only handles what has no
// file. Testing against `vite preview` would therefore prove nothing about
// prerendering, and would keep passing if prerendering broke entirely.
//
// This mirrors Vercel's order: exact file → directory index → SPA fallback,
// AND applies every matching `headers[]` rule from `../vercel.json` to every
// response (including the 501 /api answer), so all browser gates run under
// the real production security headers. Set `SERVE_DIST_NO_HEADERS=1` for
// local debugging only (prints a loud startup warning; CI gates reject it).
// Dependency-free, same reasoning as scripts/wait-preview.mjs.
//
// Run from app/: `node scripts/serve-dist.mjs [port]`

import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join, extname, normalize, resolve } from "node:path";

const appDir = dirname(dirname(fileURLToPath(import.meta.url)));
const repoRoot = dirname(appDir);
const dist = join(appDir, "dist");
const defaultVercelPath = join(repoRoot, "vercel.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".woff2": "font/woff2",
  // v6.1.0: sitemap.xml + robots.txt are generated into dist/ by
  // scripts/gen-sitemap.mjs. Without these the mirror served them as
  // application/octet-stream, which is not what Vercel does.
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

/**
 * Compile a vercel.json `headers[].source` pattern as an anchored RegExp
 * (`^…$`). Throws on path-to-regexp syntax this matcher cannot faithfully
 * model (`:param`, `*` outside parentheses, or `{}`), so a future vercel.json
 * header rule can never silently go unmirrored in local/CI testing.
 */
export function compileVercelHeaderSource(source) {
  if (typeof source !== "string" || !source.startsWith("/")) {
    throw new Error(`serve-dist: invalid vercel.json header source "${source}" (expected string starting with "/")`);
  }
  if (source.includes("{") || source.includes("}")) {
    throw new Error(`serve-dist: unsupported path-to-regexp brace syntax "{}" in vercel.json header source "${source}"`);
  }
  // Reject `:param` while allowing valid regex group prefixes `(?:`, `(?=`, `(?!`, `(?<=`, `(?<!`
  const withoutGroupPrefixes = source.replace(/\(\?(?:<[=!]|[:=!])/g, "(");
  if (/:[A-Za-z_]/.test(withoutGroupPrefixes)) {
    throw new Error(`serve-dist: unsupported path-to-regexp ":param" syntax in vercel.json header source "${source}"`);
  }
  // Reject bare `*` outside parentheses (e.g. `/*`, `/api/*`), while allowing `/(.*)`
  let depth = 0;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === "\\") { i++; continue; }
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === "*" && depth === 0) {
      throw new Error(`serve-dist: unsupported bare "*" outside parentheses in vercel.json header source "${source}"`);
    }
  }
  return new RegExp(`^${source}$`);
}

/** Load and compile all `headers[]` rules from `vercel.json`. */
export function loadVercelHeaderRules(vercelPath = defaultVercelPath) {
  const cfg = JSON.parse(readFileSync(vercelPath, "utf8"));
  const rules = Array.isArray(cfg.headers) ? cfg.headers : [];
  return rules.map((rule) => ({
    source: rule.source,
    regex: compileVercelHeaderSource(rule.source),
    headers: Array.isArray(rule.headers)
      ? rule.headers.map((h) => ({ key: String(h.key), value: String(h.value) }))
      : [],
  }));
}

/** Compute merged headers for a URL pathname (POSIX `/` path) from compiled rules. */
export function headersForPath(rawPath, rules) {
  const byLower = new Map();
  for (const rule of rules) {
    if (!rule.regex.test(rawPath)) continue;
    for (const { key, value } of rule.headers) {
      byLower.set(key.toLowerCase(), { key, value });
    }
  }
  const out = {};
  for (const { key, value } of byLower.values()) out[key] = value;
  return out;
}

/** Build the HTTP server (exported for direct programmatic checks if needed). */
export function createDistServer({
  distDir = dist,
  vercelPath = defaultVercelPath,
  disableHeaders = process.env.SERVE_DIST_NO_HEADERS === "1",
} = {}) {
  let headerRules = [];
  if (disableHeaders) {
    console.warn(
      "[serve-dist] WARNING: SERVE_DIST_NO_HEADERS=1 — vercel.json security headers are DISABLED (local debugging only; verify-csp-dom will fail)."
    );
  } else {
    headerRules = loadVercelHeaderRules(vercelPath);
  }

  const send = (res, rawPath, status, body, type) => {
    const matched = headerRules.length ? headersForPath(rawPath, headerRules) : {};
    res.writeHead(status, {
      ...matched,
      "content-type": type,
      "content-length": Buffer.byteLength(body),
    });
    res.end(body);
  };

  return createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const rawPath = decodeURIComponent(url.pathname);
    const pathname = normalize(rawPath);
    const target = join(distDir, pathname);
    if (!target.startsWith(distDir)) return send(res, rawPath, 403, "forbidden", "text/plain");

    // 1 · an exact file
    if (existsSync(target) && statSync(target).isFile()) {
      return send(res, rawPath, 200, readFileSync(target), MIME[extname(target)] ?? "application/octet-stream");
    }
    // 1b · /api/* has no serverless runtime here. Say so, loudly.
    //
    // Vercel's filesystem lookup never resolves /api/* to dist/index.html — those
    // paths are functions, and vercel.json's catch-all rewrite explicitly excludes
    // them (`/((?!api/).*)`). This mirror did not model that: an unmatched
    // /api/whatever fell through to branch 3 and returned the SPA shell with
    // **HTTP 200 and text/html**.
    //
    // That is the worst possible answer. A gate's fetch RESOLVES, `res.ok` is
    // true, and the failure only surfaces as a JSON parse error deep in a
    // component — or, if the client only checks `res.ok`, does not surface at
    // all and reads as a healthy response. v6.1.4 found /api/status doing exactly
    // this on /sources, and it is why ten gates in verify:e2e have been measuring
    // a totally degraded feed without reporting it.
    //
    // 501 + JSON is honest: the path exists in production, this harness cannot
    // serve it, and a gate that wanted it answered must route it with
    // verify-lib.mjs's mockStatus() (or its own ctx.route) rather than silently
    // parsing HTML.
    if (rawPath === "/api" || rawPath.startsWith("/api/")) {
      return send(res, rawPath, 501, JSON.stringify({
        error: "no serverless runtime in serve-dist",
        hint: "route this path in your gate — see mockStatus() in verify-lib.mjs",
        path: rawPath,
      }), MIME[".json"]);
    }

    // 2 · a directory index — this is what makes prerendered routes resolve
    const asIndex = join(target, "index.html");
    if (existsSync(asIndex)) {
      return send(res, rawPath, 200, readFileSync(asIndex), MIME[".html"]);
    }
    // 3 · SPA fallback, exactly as vercel.json's catch-all rewrite does
    return send(res, rawPath, 200, readFileSync(join(distDir, "index.html")), MIME[".html"]);
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const port = Number(process.argv[2] ?? 4173);
  createDistServer().listen(port, () => console.log(`serve-dist on http://localhost:${port}`));
}
