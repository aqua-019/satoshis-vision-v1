#!/usr/bin/env node
/**
 * verify-cbpending.mjs — what index.html decides about the boot of Home before the first paint, read from the sources.
 *
 * A script in the head cannot import, so index.html holds a second copy of `bootWillRun` and of the names in src/landing/boot/gate.ts.
 * This gate does not compare the two as text. It runs both for every set of answers and compares what they say, so either may be written
 * anew as long as it means the same. It also reads who shows the page again that the script has dimmed. No browser, no build.
 * What a browser makes of it stands in verify-coldboot-live.mjs, section 1c.
 */

import { readFileSync } from 'node:fs';
import { makeReporter } from './verify-reporter.mjs';
import {
  BOOT_KEY, bootWillRun, CANVAS_GLOBAL, COLDBOOT_FLAG, COLDBOOT_OFF, CONTEXT, ENDS_GLOBAL, PATIENCE_MS, PENDING_CLASS, RUNNING_CLASS, T0_GLOBAL,
} from './src/landing/boot/gate.ts';

const R = makeReporter('verify-cbpending');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('./index.html');
const css = read('./src/landing/landing.css');
/** The code without its comments, so that no sentence about a line passes for the line. */
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1');

/* ── 1 ── */
R.group('── 1 · index.html and gate.ts say the same for every set of answers ──');
const inline = /\/\* cb-pending:predicate:start \*\/([\s\S]*?)\/\* cb-pending:predicate:end \*\//.exec(html)?.[1].trim() ?? '';
R.ok(inline !== '', 'index.html has the rule, between its two marks');

const FLAGS = [undefined, null, COLDBOOT_OFF, 'on', '', 'OFF'];
const ADDRESSES = ['/', '', '//', '/#learn', '/?x=1', '/index.html', '/live/mempool', '/about/site'];
const BOTH = [false, true];
const ROWS = FLAGS.flatMap((flag) => ADDRESSES.flatMap((address) => BOTH.flatMap((been) => BOTH.flatMap((still) => BOTH.flatMap((saves) => BOTH.map((gl) => ({ flag, address, been, still, saves, gl })))))));
/** What a rule says to a row, and whether it has asked for a context to say it. */
const say = (rule, { flag, address, been, still, saves, gl }) => {
  let asked = 0;
  const runs = !!rule(flag, address, been, still, saves, () => (asked++, gl));
  return `${runs ? 'boot' : 'none'}, ${asked} asked`;
};
/** The rows on which the rule with this text differs from gate.ts, or null if it is no rule at all. */
const differs = (text) => {
  try {
    const rule = new Function('flag', 'address', 'been', 'still', 'saves', 'gl', text);
    return ROWS.filter((row) => say(rule, row) !== say(bootWillRun, row));
  } catch {
    return null;
  }
};

const boots = ROWS.filter((row) => say(bootWillRun, row).startsWith('boot'));
R.ok(boots.length === FLAGS.length - 1 && boots.every((row) => row.address === '/'),
  `of ${ROWS.length} sets of answers ${boots.length} have a boot: the first visit of "/" with motion, without saved data, with WebGL 2`,
  `they are: ${JSON.stringify(boots.slice(0, 8))}`);
const off = differs(inline);
R.ok(off?.length === 0,
  `index.html agrees with gate.ts on all ${ROWS.length}, also on when a context is asked for`,
  off ? `${off.length} differ, the first: ${JSON.stringify(off[0])}` : 'it does not compile');

const CLAUSES = [
  ['the switch of the gates', `if (flag === "${COLDBOOT_OFF}") return false;`],
  ['only Home', 'address === "/" && '],
  ['once in a session', '!been && '],
  ['reduced motion', '!still && '],
  ['saved data', '!saves && '],
  ['WebGL 2', ' && gl()'],
];
for (const [what, clause] of CLAUSES) {
  const without = inline.replace(clause, '');
  R.ok(without !== inline && differs(without)?.length > 0, `CONTROL: without its clause for ${what} the comparison fails`,
    without === inline ? `index.html has no "${clause}"` : 'and it does not: the table cannot tell the two apart');
}

/* ── 2 ── */
R.group('── 2 · both name the same things ──');
const script = code(/<script>\s*window\.__xmriBootWillRun[\s\S]*?<\/script>/.exec(html)?.[0] ?? '');
for (const [what, text] of [
  ['the switch of the gates', `window.${COLDBOOT_FLAG},`],
  ['the key in the session', `KEY = "${BOOT_KEY}"`],
  ['the canvas that is handed on', `window.${CANVAS_GLOBAL} = canvas`],
  ['the moment it began', `window.${T0_GLOBAL} = performance.now()`],
  ['what ends the boot', `window.${ENDS_GLOBAL} = `],
  ['the class on <html>', `classList.add("${PENDING_CLASS}")`],
])
  R.ok(script.includes(text), `index.html: ${what} (${text})`, 'not in the script that decides');
const asks = /getContext\("webgl2", (\{[^}]*\})\)/.exec(script)?.[1] ?? '';
const words = (text) => { try { return JSON.stringify(new Function(`return ${text}`)()); } catch { return `unreadable: ${text}`; } };
R.ok(words(asks) === JSON.stringify(CONTEXT), 'both ask for the context with the same words', `index.html ${words(asks)}, gate.ts ${JSON.stringify(CONTEXT)}`);

/* ── 3 ── */
R.group('── 3 · a page that was dimmed is shown again ──');
const removes = `classList.remove("${PENDING_CLASS}")`;
const watchdog = code(/setTimeout\(function \(\) \{[\s\S]*?__xmriBootTimeoutMs/.exec(html)?.[0] ?? '');
R.ok(watchdog.includes(removes) && watchdog.indexOf(removes) < watchdog.indexOf('if ('),
  'index.html: the watchdog does it, whatever else it finds', 'not there, or only inside of a condition');
const main = code(read('./src/main.tsx'));
R.ok(main.includes(removes) && (main.match(/showThePage\(\);/g) ?? []).length === 2,
  'main.tsx: both ways on which the page does not start do it');
R.ok(code(read('./src/landing/boot/Stage.tsx')).includes('root.classList.remove(PENDING_CLASS);'),
  'Stage.tsx: the page does it when it takes the boot over');
const lift = new RegExp(`html\\.${PENDING_CLASS} :is\\([^{]*\\{\\s*animation: (h-lift) [\\d.]+s ([\\d.]+)s forwards;`).exec(css);
R.ok(lift !== null && Number(lift[2]) * 1000 === PATIENCE_MS,
  `landing.css: the page lifts by itself after ${PATIENCE_MS / 1000} s, as long as the page's script waits`, `it says ${lift?.[2] ?? 'nothing'}`);
const dims = [...code(css).matchAll(new RegExp(`html[^{}]*\\.(?:${PENDING_CLASS}|${RUNNING_CLASS})[^{}]*\\{([^}]*)\\}`, 'g'))].map((rule) => rule[1]);
R.ok(dims.some((rule) => /opacity: 0\.004;/.test(rule)) && !dims.some((rule) => /visibility|display: none/.test(rule)),
  'landing.css: the page is dimmed and not hidden, so a reader of the screen has it',
  `${dims.length} rules under the two classes`);
const last = script.lastIndexOf(`classList.add("${PENDING_CLASS}")`);
R.ok(last > script.indexOf('try {') && script.indexOf('} catch', last) > last && !/getContext|sessionStorage|matchMedia/.test(script.slice(last)),
  'index.html: the class comes last, after all that can throw, and a throw leaves the page as it is');

process.exit(R.finish());
