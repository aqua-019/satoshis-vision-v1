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
// This mirrors Vercel's order:
//   no slash at the end (308) → redirects[] → exact file → /api/* (501) → directory index → rewrites[] → 404.html (HTTP 404)
// AND applies every matching `headers[]` rule from `../vercel.json` to every
// response (including 301, 404, and 501 /api), so all browser gates run under
// the real production routing and security headers. Set `SERVE_DIST_NO_HEADERS=1`
// for local debugging only (prints a loud startup warning; CI gates reject it).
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
  ".webp": "image/webp",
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

/**
 * Compile a vercel.json `redirects[].source` or `rewrites[].source` path
 * pattern into a matcher supporting exact segments, `:param`, and `:param*`.
 */
export function compileVercelRoutePattern(source) {
  if (typeof source !== "string" || !source.startsWith("/")) {
    throw new Error(`serve-dist: invalid vercel.json route source "${source}"`);
  }
  const paramNames = [];
  const escaped = source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Match :name* (greedy rest-of-path) and :name (single segment)
  const regexBody = escaped.replace(/:([A-Za-z_][A-Za-z0-9_]*)(\\\*)?/g, (_m, name, star) => {
    paramNames.push({ name, star: Boolean(star) });
    return star ? "(.*)" : "([^/]+)";
  });
  return {
    source,
    paramNames,
    regex: new RegExp(`^${regexBody}$`),
  };
}

/**
 * What this server can read of `has`: a host, and a plain word in the query. Vercel takes the value for a regular
 * expression, so one that is more than a word, and any other kind of condition, throws when the rules are loaded.
 */
function knownHas(hasList, source) {
  for (const { type, key, value } of hasList) {
    if (type === "host" || (type === "query" && key && /^[a-z0-9]+$/i.test(value ?? ""))) continue;
    throw new Error(`serve-dist: unsupported vercel.json "has" condition ${JSON.stringify({ type, key, value })} at "${source}"`);
  }
  return hasList;
}

/**
 * A query is read as Vercel read it on a preview on 27 Dec 2026: the value is decoded and compared as a whole, capitals
 * or not. Of two with the same key the last one counts. The key itself minds capitals, and what else is asked does not matter.
 */
function matchVercelHas(hasList, req, query) {
  const hostHeader = String(req.headers.host || "").split(":")[0].toLowerCase();
  return hasList.every(({ type, key, value }) =>
    (type === "host" ? hostHeader : query.getAll(key).at(-1)?.toLowerCase()) === String(value || "").toLowerCase());
}

function resolveDestination(template, params, incomingSearch) {
  let out = template;
  for (const [name, value] of Object.entries(params)) {
    out = out.replaceAll(`:${name}*`, value).replaceAll(`:${name}`, value);
  }
  const hashIdx = out.indexOf("#");
  const beforeHash = hashIdx === -1 ? out : out.slice(0, hashIdx);
  const hashPart = hashIdx === -1 ? "" : out.slice(hashIdx);
  const qIdx = beforeHash.indexOf("?");
  const basePath = qIdx === -1 ? beforeHash : beforeHash.slice(0, qIdx);
  const destSearch = qIdx === -1 ? "" : beforeHash.slice(qIdx + 1);

  const merged = new URLSearchParams(destSearch);
  if (incomingSearch) {
    for (const [k, v] of new URLSearchParams(incomingSearch).entries()) {
      if (!merged.has(k)) merged.append(k, v);
    }
  }
  const qs = merged.toString();
  return `${basePath}${qs ? `?${qs}` : ""}${hashPart}`;
}

/** Load compiled `redirects[]` and non-/api `rewrites[]` from `vercel.json`, and whether an address may end with a slash. */
export function loadVercelRouteRules(vercelPath = defaultVercelPath) {
  const cfg = JSON.parse(readFileSync(vercelPath, "utf8"));
  const redirects = (Array.isArray(cfg.redirects) ? cfg.redirects : []).map((rule) => ({
    ...compileVercelRoutePattern(rule.source),
    has: knownHas(Array.isArray(rule.has) ? rule.has : [], rule.source),
    destination: String(rule.destination),
    statusCode: Number(rule.statusCode) || 301,
  }));
  const rewrites = (Array.isArray(cfg.rewrites) ? cfg.rewrites : [])
    .filter((rule) => !String(rule.source).startsWith("/api/") && !String(rule.destination).startsWith("/api/"))
    .map((rule) => ({
      ...compileVercelRoutePattern(rule.source),
      has: knownHas(Array.isArray(rule.has) ? rule.has : [], rule.source),
      destination: String(rule.destination),
    }));
  return { redirects, rewrites, noSlash: cfg.trailingSlash === false };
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
  const { redirects: redirectRules, rewrites: rewriteRules, noSlash } = loadVercelRouteRules(vercelPath);

  const send = (res, rawPath, status, body, type, extraHeaders = {}) => {
    const matched = headerRules.length ? headersForPath(rawPath, headerRules) : {};
    res.writeHead(status, {
      ...matched,
      ...extraHeaders,
      "content-type": type,
      "content-length": Buffer.byteLength(body),
    });
    res.end(body);
  };

  const tryMatch = (rules, rawPath, req, query) => {
    for (const rule of rules) {
      if (!matchVercelHas(rule.has, req, query)) continue;
      const m = rule.regex.exec(rawPath);
      if (!m) continue;
      const params = {};
      rule.paramNames.forEach((p, idx) => {
        params[p.name] = m[idx + 1] ?? "";
      });
      return { rule, params };
    }
    return null;
  };

  return createServer((req, res) => {
    let url, rawPath;
    try {
      url = new URL(req.url, "http://localhost");
      rawPath = decodeURIComponent(url.pathname);
    } catch {
      return send(res, "/", 400, "bad request", "text/plain");
    }
    const pathname = normalize(rawPath);
    const target = join(distDir, pathname);
    if (!target.startsWith(distDir)) return send(res, rawPath, 403, "forbidden", "text/plain");

    // 0a · `trailingSlash: false`: the same address without the slash
    if (noSlash && /.\/$/.test(url.pathname)) {
      return send(res, rawPath, 308, "", "text/plain; charset=utf-8", { location: url.pathname.slice(0, -1) + url.search });
    }

    // 0 · redirects[] from vercel.json (evaluated before filesystem on Vercel)
    const redirHit = tryMatch(redirectRules, rawPath, req, url.searchParams);
    if (redirHit) {
      const location = resolveDestination(redirHit.rule.destination, redirHit.params, url.search);
      return send(res, rawPath, redirHit.rule.statusCode, "", "text/plain; charset=utf-8", {
        location,
      });
    }

    // 1 · an exact file (includes /.well-known/security.txt, /assets/*, /sitemap.xml, etc.)
    if (existsSync(target) && statSync(target).isFile()) {
      return send(res, rawPath, 200, readFileSync(target), MIME[extname(target)] ?? "application/octet-stream");
    }
    // 1b · /api/* has no serverless runtime here. Say so, loudly.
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

    // 3 · explicit non-/api rewrites from vercel.json (e.g. /live/mempool/tx/:txid -> /live/mempool/index.html)
    const rewriteHit = tryMatch(rewriteRules, rawPath, req, url.searchParams);
    if (rewriteHit) {
      const destPath = resolveDestination(rewriteHit.rule.destination, rewriteHit.params, "").split("?")[0].split("#")[0];
      const destTarget = join(distDir, normalize(destPath));
      if (destTarget.startsWith(distDir)) {
        if (existsSync(destTarget) && statSync(destTarget).isFile()) {
          return send(res, rawPath, 200, readFileSync(destTarget), MIME[extname(destTarget)] ?? MIME[".html"]);
        }
        const destIndex = join(destTarget, "index.html");
        if (existsSync(destIndex)) {
          return send(res, rawPath, 200, readFileSync(destIndex), MIME[".html"]);
        }
      }
    }

    // 4 · real HTTP 404 serving dist/404.html (mirrors Vercel's 404.html fallback)
    const notFoundPath = join(distDir, "404.html");
    if (existsSync(notFoundPath) && statSync(notFoundPath).isFile()) {
      return send(res, rawPath, 404, readFileSync(notFoundPath), MIME[".html"]);
    }
    return send(res, rawPath, 404, "404 Not Found", "text/plain; charset=utf-8");
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const port = Number(process.argv[2] ?? 4173);
  createDistServer().listen(port, () => console.log(`serve-dist on http://localhost:${port}`));
}
