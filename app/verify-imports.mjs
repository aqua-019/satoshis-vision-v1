#!/usr/bin/env node
/**
 * verify-imports.mjs — Windows-safe dynamic import() static guard (-12).
 *
 * On Windows, Node's ESM loader rejects bare filesystem paths like
 * `import(join(__dirname, 'scripts', 'routes.mjs'))` with
 * `ERR_UNSUPPORTED_ESM_URL_SCHEME`, while Linux accepts them. That asymmetry
 * kept `verify-protocol.mjs` and `verify-terms.mjs` unrunnable on bare Windows
 * and hid a real -11 regression (`verify-protocol` §4) until CI ran.
 *
 * Scans `app/*.mjs`, `app/scripts/**\/*.mjs`, and `api/_tests/**\/*.mjs` offline
 * (no browser, no dist/ required) and fails on any live `import(...)` call
 * whose argument is not one of:
 *   1. a single/double-quoted string literal starting with `./`, `../`, or `node:`
 *   2. a `pathToFileURL(...)` or `pathToFileURL(...).href` call
 *   3. an explicit guarded allow-list entry with a documented reason
 *
 * Run: node verify-imports.mjs
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeReporter } from './verify-reporter.mjs';

const APP_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(APP_DIR, '..');
const R = makeReporter('verify-imports');

/** Walk a directory recursively for `.mjs` files. */
function walkMjs(dir, recursive = true, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (recursive) walkMjs(abs, true, out);
    } else if (entry.isFile() && entry.name.endsWith('.mjs')) {
      out.push(abs);
    }
  }
  return out;
}

/**
 * Character-level scanner that extracts every live `import(...)` call with its
 * 1-based line number and balanced-parentheses argument expression, ignoring
 * comments (`//`, `/* ... *\/`) and string/template literals.
 */
export function extractDynamicImports(src) {
  const hits = [];
  let i = 0;
  let line = 1;
  let quote = null; // null | "'" | '"' | '`'
  let prevTok = 'expr'; // 'expr' (regex literal allowed after /) | 'val' (division)
  const REGEX_PRE_WORDS = new Set([
    'return', 'case', 'throw', 'in', 'of', 'typeof', 'void', 'delete', 'await', 'yield', 'else', 'do', 'new',
  ]);

  while (i < src.length) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '\n') {
      line++;
      i++;
      continue;
    }
    if (quote) {
      if (c === '\\') {
        if (d === '\n') line++;
        i += 2;
        continue;
      }
      if (c === quote) {
        quote = null;
        prevTok = 'val';
      }
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      quote = c;
      i++;
      continue;
    }
    if (c === '/' && d === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && d === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }
    if (c === '/' && prevTok === 'expr') {
      let k = i + 1;
      let inClass = false;
      let closed = false;
      while (k < src.length && src[k] !== '\n') {
        if (src[k] === '\\') {
          k += 2;
          continue;
        }
        if (src[k] === '[') inClass = true;
        else if (src[k] === ']') inClass = false;
        else if (src[k] === '/' && !inClass) {
          closed = true;
          k++;
          while (k < src.length && /[a-z]/i.test(src[k])) k++;
          break;
        }
        k++;
      }
      if (closed) {
        prevTok = 'val';
        i = k;
        continue;
      }
    }
    if (/[A-Za-z_$]/.test(c)) {
      let end = i + 1;
      while (end < src.length && /[A-Za-z0-9_$]/.test(src[end])) end++;
      const word = src.slice(i, end);
      if (word === 'import' && (i === 0 || src[i - 1] !== '.')) {
        const callLine = line;
        let j = end;
        while (j < src.length && /\s/.test(src[j])) {
          if (src[j] === '\n') line++;
          j++;
        }
        if (src[j] === '(') {
          let depth = 1;
          let k = j + 1;
          let qs = null;
          while (k < src.length && depth > 0) {
            const kc = src[k];
            const kd = src[k + 1];
            if (kc === '\n') line++;
            if (qs) {
              if (kc === '\\') {
                if (kd === '\n') line++;
                k += 2;
                continue;
              }
              if (kc === qs) qs = null;
              k++;
              continue;
            }
            if (kc === '"' || kc === "'" || kc === '`') {
              qs = kc;
              k++;
              continue;
            }
            if (kc === '/' && kd === '/') {
              while (k < src.length && src[k] !== '\n') k++;
              continue;
            }
            if (kc === '/' && kd === '*') {
              k += 2;
              while (k < src.length && !(src[k] === '*' && src[k + 1] === '/')) {
                if (src[k] === '\n') line++;
                k++;
              }
              k += 2;
              continue;
            }
            if (kc === '(') depth++;
            else if (kc === ')') depth--;
            k++;
          }
          const arg = src.slice(j + 1, k - 1).trim();
          hits.push({ line: callLine, arg });
          prevTok = 'val';
          i = k;
          continue;
        }
      }
      prevTok = REGEX_PRE_WORDS.has(word) ? 'expr' : 'val';
      i = end;
      continue;
    }
    if (/[0-9]/.test(c) || c === ')' || c === ']') {
      prevTok = 'val';
    } else if (!/\s/.test(c)) {
      prevTok = 'expr';
    }
    i++;
  }
  return hits;
}

const SAFE_LITERAL_RE = /^'(?:\.\/|\.\.\/|node:)[^'\r\n]*'$|^"(?:\.\/|\.\.\/|node:)[^"\r\n]*"$/;
const SAFE_CALLER_LITERAL_RE = /^'(?:\.\/|\.\.\/|file:|node:)[^'\r\n]*'$|^"(?:\.\/|\.\.\/|file:|node:)[^"\r\n]*"$/;

/** True iff `arg` is purely `pathToFileURL(<non-empty>)` or `pathToFileURL(<non-empty>).href`. */
export function isPathToFileUrlCall(arg) {
  const m = /^pathToFileURL\s*\(/.exec(arg);
  if (!m) return false;
  let depth = 1;
  let i = m[0].length;
  let qs = null;
  while (i < arg.length && depth > 0) {
    const c = arg[i];
    if (qs) {
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (c === qs) qs = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      qs = c;
      i++;
      continue;
    }
    if (c === '(') depth++;
    else if (c === ')') depth--;
    i++;
  }
  if (depth !== 0) return false;
  const inner = arg.slice(m[0].length, i - 1).trim();
  const tail = arg.slice(i).trim();
  return inner.length > 0 && (tail === '' || tail === '.href');
}

/** Explicit allow-list, keyed by `relPath::arg`, each paired with a live guard in §2. */
const ALLOW_LIST = new Map([
  [
    'app/verify-releases.mjs::spec',
    'loadLeaf(spec) try/catch wrapper around dynamic import (p4·01 / #186); call sites guarded in §2',
  ],
  [
    "app/verify-hero.mjs::'./' + TABLE",
    "concatenates './' with top-level POSIX relative constant TABLE; TABLE literal guarded in §2",
  ],
]);

export function classifyImportArg(relPath, arg) {
  if (SAFE_LITERAL_RE.test(arg)) {
    const kind = arg.slice(1).startsWith('node:') ? 'node: builtin literal' : 'relative string literal';
    return { ok: true, kind, status: 'ok', reason: '' };
  }
  if (isPathToFileUrlCall(arg)) {
    return { ok: true, kind: 'pathToFileURL(...)', status: 'ok', reason: '' };
  }
  const allowReason = ALLOW_LIST.get(`${relPath}::${arg}`);
  if (allowReason) {
    return { ok: true, kind: 'allow-listed', status: 'allow-listed', reason: allowReason };
  }
  return {
    ok: false,
    kind: 'unsafe/bare dynamic import',
    status: 'violation',
    reason: `argument ${JSON.stringify(arg)} is not a ./, ../, node: literal, pathToFileURL(...) call, or allow-listed expression`,
  };
}

export function auditSource(relPath, src) {
  const hits = extractDynamicImports(src).map((h) => ({
    relPath,
    line: h.line,
    arg: h.arg,
    ...classifyImportArg(relPath, h.arg),
  }));
  const violations = hits.filter((h) => !h.ok);
  return { hits, violations };
}

/* ══ §0 · instrument floors & file sweep ════════════════════════════════ */
R.group('§0 · scan app/*.mjs, app/scripts/**/*.mjs, and api/_tests/**/*.mjs');
const targetFiles = [
  ...walkMjs(APP_DIR, false),
  ...walkMjs(join(APP_DIR, 'scripts'), true),
  ...walkMjs(join(REPO_ROOT, 'api', '_tests'), true),
];
R.ok(
  targetFiles.length >= 45,
  `scanned ${targetFiles.length} .mjs gate/script files across app/, app/scripts/, and api/_tests/ (floor >= 45)`,
);

/* ══ §1 · every live dynamic import() is Windows-safe ═══════════════════ */
R.group('§1 · every live dynamic import() is relative, node:, pathToFileURL(...), or allow-listed');
const allHits = [];
const allViolations = [];
const usedAllowKeys = new Set();

for (const absPath of targetFiles) {
  const relPath = relative(REPO_ROOT, absPath).replace(/\\/g, '/');
  const src = readFileSync(absPath, 'utf8');
  const { hits, violations } = auditSource(relPath, src);
  for (const h of hits) {
    allHits.push(h);
    if (h.status === 'allow-listed') usedAllowKeys.add(`${relPath}::${h.arg}`);
  }
  allViolations.push(...violations);
}

R.ok(
  allHits.length >= 20,
  `inspected ${allHits.length} live dynamic import() call(s) (floor >= 20 — empty sweep would pass vacuously)`,
);
R.ok(
  allViolations.length === 0,
  allViolations.length === 0
    ? `0 unsafe dynamic import() calls across ${targetFiles.length} files`
    : `${allViolations.length} unsafe dynamic import() call(s) found`,
  allViolations.map((v) => `${v.relPath}:${v.line} -> import(${v.arg}) [${v.reason}]`).join('\n     '),
);
R.ok(
  usedAllowKeys.size === ALLOW_LIST.size,
  `every allow-list entry is live (${usedAllowKeys.size}/${ALLOW_LIST.size} matched — no stale exemptions)`,
  usedAllowKeys.size === ALLOW_LIST.size
    ? ''
    : `unmatched: ${[...ALLOW_LIST.keys()].filter((k) => !usedAllowKeys.has(k)).join(', ')}`,
);

/* ══ §2 · guarded allow-list checks (never trust an exemption blind) ════ */
R.group('§2 · allow-listed helpers only receive Windows-safe specifiers');
{
  const relSrc = readFileSync(join(APP_DIR, 'verify-releases.mjs'), 'utf8');
  const loadLeafCalls = [...relSrc.matchAll(/\bloadLeaf\s*\(([^)\n]+)\)/g)]
    .map((m) => m[1].trim())
    .filter((arg) => arg !== 'spec'); // exclude declaration `const loadLeaf = async (spec) =>`
  R.ok(
    loadLeafCalls.length >= 2,
    `verify-releases.mjs has ${loadLeafCalls.length} loadLeaf(...) call site(s) (floor >= 2)`,
  );
  const badCalls = loadLeafCalls.filter((arg) => !SAFE_CALLER_LITERAL_RE.test(arg) && !isPathToFileUrlCall(arg));
  R.ok(
    badCalls.length === 0,
    `every loadLeaf(...) caller passes a relative/file: literal or pathToFileURL(...) (${loadLeafCalls.join(', ')})`,
    badCalls.length ? `unsafe caller(s): ${badCalls.join(', ')}` : '',
  );
}
{
  const heroSrc = readFileSync(join(APP_DIR, 'verify-hero.mjs'), 'utf8');
  const m = heroSrc.match(/^\s*const\s+TABLE\s*=\s*(['"])([^'"\r\n]+)\1\s*;/m);
  const val = m ? m[2] : null;
  const safeTable =
    typeof val === 'string' &&
    val.length > 0 &&
    !val.includes('\\') &&
    !/^[A-Za-z]:/.test(val) &&
    !val.startsWith('/');
  R.ok(
    safeTable,
    `verify-hero.mjs TABLE constant is a plain relative POSIX path (${JSON.stringify(val)})`,
  );
}

/* ══ §3 · planted controls (same instrument, two polarities) ════════════ */
R.group('§3 · planted controls prove the guard flags bare Windows paths and ignores prose');
{
  const ctrlBareJoin = auditSource(
    'app/verify-fixture.mjs',
    "const mod = await import(join(__dirname, 'x.mjs'));\n",
  );
  R.ok(
    ctrlBareJoin.violations.length === 1 &&
      ctrlBareJoin.violations[0].arg === "join(__dirname, 'x.mjs')",
    "CONTROL · planted `import(join(__dirname, 'x.mjs'))` is flagged RED (1 violation)",
    JSON.stringify(ctrlBareJoin),
  );

  const ctrlWinDrive = auditSource(
    'app/verify-fixture.mjs',
    "const mod = await import('C:\\\\repo\\\\x.mjs');\n",
  );
  R.ok(
    ctrlWinDrive.violations.length === 1,
    'CONTROL · bare Windows drive-letter string literal is flagged RED (1 violation)',
    JSON.stringify(ctrlWinDrive),
  );

  const ctrlBareIdent = auditSource(
    'app/verify-fixture.mjs',
    'const mod = await import(targetPath);\n',
  );
  R.ok(
    ctrlBareIdent.violations.length === 1,
    'CONTROL · unlisted dynamic identifier `import(targetPath)` is flagged RED (1 violation)',
    JSON.stringify(ctrlBareIdent),
  );

  const ctrlCompound = auditSource(
    'app/verify-fixture.mjs',
    "const mod = await import(pathToFileURL(a).href || join(__dirname, 'x.mjs'));\n",
  );
  R.ok(
    ctrlCompound.violations.length === 1,
    'CONTROL · compound `pathToFileURL(...) || join(...)` cannot slip past the prefix check (1 violation)',
    JSON.stringify(ctrlCompound),
  );

  const ctrlProse = auditSource(
    'app/verify-fixture.mjs',
    "// import(join(__dirname, 'x.mjs'))\n/* import(join(__dirname, 'y.mjs')) */\nconst s = \"import(join(__dirname, 'z.mjs'))\";\n",
  );
  R.ok(
    ctrlProse.hits.length === 0 && ctrlProse.violations.length === 0,
    'CONTROL · comments and string literals mentioning `import(...)` produce 0 false positives',
    JSON.stringify(ctrlProse),
  );

  const ctrlRegexQuote = auditSource(
    'app/verify-fixture.mjs',
    "const RE = /^'/;\nconst mod = await import(join(__dirname, 'x.mjs'));\n",
  );
  R.ok(
    ctrlRegexQuote.violations.length === 1,
    'CONTROL · a quote inside a regex literal does not blind the scanner to a subsequent bare import() (1 violation)',
    JSON.stringify(ctrlRegexQuote),
  );

  const ctrlValid = auditSource(
    'app/verify-fixture.mjs',
    [
      "await import('./a.mjs');",
      "await import('../b.mjs');",
      "await import('node:fs');",
      "await import(pathToFileURL(join(__dirname, 'c.mjs')).href);",
      "await import(pathToFileURL(join(__dirname, 'd.mjs')));",
    ].join('\n'),
  );
  R.ok(
    ctrlValid.hits.length === 5 && ctrlValid.violations.length === 0,
    'CONTROL · relative literals, node: builtins, and pathToFileURL(...) forms all pass (5/5 ok)',
    JSON.stringify(ctrlValid),
  );
}

if (process.argv.includes('--list')) {
  for (const h of allHits) {
    console.log(`${h.relPath}:${h.line} | ${h.arg} | ${h.kind} | ${h.status}`);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  process.exit(R.finish());
}
