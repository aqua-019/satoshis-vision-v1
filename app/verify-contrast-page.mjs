/* verify-contrast-page.mjs — what verify-contrast measures with: every address of the site, an answer
   for each of its feeds, and the measure itself.
   Not a gate: it asserts nothing, and nothing runs it.

   THE MEASURE. Every text that a reader can see, each with the size it has on the screen and the ink
   that the browser ends up with, over what is behind it. What is behind it is not worked out from
   the style sheets: the page is photographed with its glyphs taken away, and the ink is laid over the
   pixels of that picture, one em of the text after the other. The worst em is the text's contrast.

     · the size is the computed one times whatever scales it, a drawing's own scale among them
     · the ink is the computed colour times every opacity from the text up to the page
     · a text on a <canvas> is noted when it is drawn, and not drawn, so it has a clean picture too
     · a text's glow is taken away with it: it belongs to the text and not to what is behind it

   Every /api/* answer is a fixture, so a run says the same thing twice. All ids, prices and pools are
   made up. */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { inflate } from 'node:zlib';
import { STATUS_FIXTURE } from './verify-fixtures.mjs';
import { T0, handler, id, world } from './verify-mm-page.mjs';
import { R, ROUTES } from './scripts/routes.mjs';
import { IA } from './src/nav/ia.ts';

/* ── the addresses ─────────────────────────────────────────────────────── */

/** Every address of the site, from the lists that the site itself is made from: the routes, and what the menu
    leads to, which has each tab, simulator and protocol page. One transaction, and one address that is none. */
export function addresses() {
  const menu = IA.flatMap((s) => s.cols.flatMap((c) => c.items.map((i) => i.p)));
  return [...new Set([...ROUTES, ...menu.map((p) => p.split('#')[0]), `${R.LIVE_MEMPOOL}/tx/${id(1)}`, '/no-such-page'])];
}

/** The paths of App.tsx's own table that none of the addresses opens: a page may be in the router and in no list. */
export function unopened(list = addresses()) {
  const app = readFileSync(new URL('./src/App.tsx', import.meta.url), 'utf8'), at = list.map((a) => a.split('?')[0]);
  return [...app.matchAll(/<Route\s+(?:key=\{[^}]*\}\s+)?path=(?:"([^"]+)"|\{(\w[\w.]*)\}|\{`([^`]+)`\})(?!\s+element=\{<RedirectTo)/g)]
    .map(([, plain, name, made]) => plain ?? (made ?? `\${${name}}`).replace(/\$\{R\.(\w+)\}/g, (_, k) => R[k]))
    .filter((path) => path !== '*' && !at.some((a) => new RegExp(`^${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:\w+/g, '[^/]+')}$`).test(a)));
}

/* ── the feeds ─────────────────────────────────────────────────────────── */

const NOW = T0 * 1000, DAY = 86_400_000, HOUR = 3_600_000;
const iso = (t) => new Date(t).toISOString();

const COINS = {
  peers: [['monero', 'XMR', 'Monero', 2, 372.1, 6.87e9], ['zcash', 'ZEC', 'Zcash', 1, 486, 7.94e9], ['bytecoin', 'BCN', 'Bytecoin', 3, 0.0014, 2.658e8],
    ['decred', 'DCR', 'Decred', 4, 14.6, 2.345e8], ['mimblewimblecoin', 'MWC', 'MimbleWimbleCoin', 5, 11.9, 1.234e8], ['pirate-chain', 'ARRR', 'Pirate Chain', 6, 0.21, 4.1e7],
    ['verge', 'XVG', 'Verge', 7, 0.0019, 3.13e7], ['nockchain', 'NOCK', 'Nockchain', 8, 0.62, 2.76e7], ['zcoin', 'FIRO', 'Firo', 9, 0.88, 1.26e7]],
  majors: [['monero', 'XMR', 'Monero', 26, 372.1, 6.87e9], ['bitcoin', 'BTC', 'Bitcoin', 1, 97_000, 1.9e12], ['ethereum', 'ETH', 'Ethereum', 2, 3_100, 3.7e11],
    ['binancecoin', 'BNB', 'BNB', 4, 690, 9.9e10], ['ripple', 'XRP', 'XRP', 6, 2.1, 1.2e11], ['solana', 'SOL', 'Solana', 7, 178, 8.6e10],
    ['tron', 'TRX', 'TRON', 8, 0.27, 2.3e10], ['figure-heloc', 'FIGR_HELOC', 'Figure Heloc', 9, 1.03, 1.1e10], ['whitebit', 'WBT', 'WhiteBIT Coin', 10, 42, 6.1e9]],
};
const CHARTED = { peers: 6, majors: 9 };

/** A price that goes up and down, `n` steps of `step` that end now. */
const walk = (n, step, from) => {
  let p = from;
  return Array.from({ length: n }, (_, i) => [NOW - (n - 1 - i) * step, (p *= 1 + Math.sin(i / 7.3) * 0.004 + Math.cos(i / 31.1) * 0.002)]);
};
const markets = (days) => {
  const group = (g) => ({
    status: 'live', at: NOW, source: g === 'peers' ? 'category:privacy-coins' : 'market_cap_desc',
    members: COINS[g].map(([coin, symbol, name, rank, price, marketCap], i) => ({ id: coin, symbol, name, rank, price, marketCap, change24h: 1.5 - i * 0.3, charted: i < CHARTED[g], pinned: coin === 'monero' })),
    excluded: [{ id: 'tether', reason: 'pegged' }, { id: 'usd-coin', reason: 'pegged' }],
  });
  const lines = (g) => COINS[g].slice(0, CHARTED[g]).map(([coin, symbol], i) => {
    const rows = walk(31, (days * DAY) / 31, 100 + i * 7);
    return { id: coin, symbol, status: 'live', at: NOW, t: rows.map((r) => r[0]), p: rows.map((r) => r[1]) };
  });
  return {
    v: 1, days, fetchedAt: iso(NOW), partial: false,
    meta: { status: 'live', ath: 542.33, athDate: '2018-01-09', atl: 0.212967, atlDate: '2015-01-14' },
    rankings: { peers: group('peers'), majors: group('majors') },
    series: { peers: lines('peers'), majors: lines('majors') },
  };
};
const VENUES = [['Kraken', 'USD', 5.1e7, 0.04, 'green'], ['KuCoin', 'USDT', 3.2e7, 0.06, 'green'], ['Bitfinex', 'USD', 9.4e6, 0.21, 'yellow'], ['MEXC', 'USDT', 8.8e6, 0.12, 'green'], ['Gate', 'USDT', 6.1e6, 0.3, 'red'], ['TradeOgre', 'BTC', 7.7e5, 1.4, null]];
const tickers = {
  tickers: VENUES.map(([name, target, usd, spread, trust], i) => ({
    base: 'XMR', target, market: { name, identifier: name.toLowerCase() }, converted_volume: { usd }, bid_ask_spread_percentage: spread, trust_score: trust, is_anomaly: i === 5, is_stale: false,
  })),
};
const coingecko = (q) => {
  const path = q.get('path') ?? '', days = Number(q.get('days')) || 30, from = q.get('vs_currency') === 'btc' ? 0.0038 : 372;
  if (path.includes('tickers')) return tickers;
  if (path.includes('ohlc')) return walk(days <= 30 ? days * 6 : days >> 2, days <= 30 ? 4 * HOUR : 4 * DAY, from).map(([t, p]) => [t, p, p * 1.02, p * 0.98, p * 1.005]);
  if (!path.includes('market_chart')) return null;
  const prices = days <= 90 ? walk(days * 24, HOUR, from) : walk(days, DAY, from);
  return { prices, total_volumes: prices.map(([t]) => [t, 1.2e8]) };
};

const REPO = 'https://github.com/aqua-019/satoshis-vision-v1';
const ledger = {
  rev: 1, source: 'ledger', repo: 'aqua-019/satoshis-vision-v1', fetchedAt: iso(NOW), polledAt: iso(NOW - HOUR), store: 'live', bodyCap: 2000,
  counts: { pulls: 3, commits: 2 },
  pulls: [
    { v: '#903', note: 'a release with a text', date: '2027-01-14', url: `${REPO}/pull/903`, body: 'The first line of what it says.\nAnd a second one.', bodyTruncated: false },
    { v: '#902', note: 'a release whose text is cut', date: '2027-01-13', url: `${REPO}/pull/902`, body: 'What it says, cut short by the server.', bodyTruncated: true },
    { v: '#901', note: 'a release without a text', date: '2027-01-12', url: `${REPO}/pull/901`, body: '', bodyTruncated: false },
  ],
  commits: ['a', 'b'].map((c, i) => ({ sha: c.repeat(16), short: c.repeat(7), note: `feat(ledger): line ${i + 1} of the work log`, date: '2027-01-14', url: `${REPO}/commit/${c.repeat(7)}` })),
};

/** What /api/nodes says, by its own handler over the fixture that its gate uses, read at the pinned time. */
const nodes = await (async () => {
  const need = createRequire(import.meta.url), answer = need('../api/nodes.js'), read = need('../api/_fixtures/monerofail-health.json');
  let body = null;
  const res = { setHeader: () => res, getHeader: () => undefined, status: () => res, json: (b) => { body = b; return res; }, end: () => res };
  const real = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => read });
  try { answer._resetCache(); await answer({ method: 'GET', query: {}, url: '/api/nodes' }, res); } finally { globalThis.fetch = real; }
  if (body?.status !== 'live') throw new Error('verify-contrast-page: /api/nodes did not answer over its fixture, so the panel would be measured empty');
  return { ...body, at: iso(NOW), sampledAt: iso(NOW - HOUR) };
})();

/** Every feed of the site. `failed`: none of them answers. */
export function feeds({ failed = false } = {}) {
  const mempool = handler(world({ long: 100, answer: { receive_time_source: 'first_seen' } }));
  return (route) => {
    const u = new URL(route.request().url()), p = u.pathname, q = u.searchParams;
    const json = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) }).catch(() => {});
    if (failed) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"no"}' }).catch(() => {});
    if (p === '/api/markets') return json(markets(Number(q.get('days')) || 30));
    if (p === '/api/nodes') return json(nodes);
    if (p === '/api/status') return json(STATUS_FIXTURE);
    if (p === '/api/releases') return json(ledger);
    if (p === '/api/feeds' && q.get('src') === 'ghrepo') return json({ stars: 9_500, issues: 412, pushed: iso(NOW - 3 * DAY), issueAt: iso(NOW - DAY) });
    // the Updates page keeps what it was built with unless a newer state comes
    if (p === '/api/feeds' && q.get('src') === 'upgrade') return json(null);
    const cg = p === '/api/coingecko' ? coingecko(q) : null;
    return cg ? json(cg) : mempool(route);
  };
}

/* ── inside the page ───────────────────────────────────────────────────── */

/** Before the page's own script: the texts that are put on a canvas. */
const BEFORE = () => {
  const w = (window.__text = { drawn: new Map() });
  // the browser's own clock, for what waits in here: the page's may be held
  w.now = performance.now.bind(performance);
  w.frame = requestAnimationFrame.bind(window);
  w.idle = requestIdleCallback.bind(window);
  const { fillText, strokeText, clearRect } = CanvasRenderingContext2D.prototype;
  const note = (own, inkOf) => function (text, x, y, ...rest) {
    const c = this.canvas;
    if (!c.isConnected) return own.call(this, text, x, y, ...rest);
    const m = this.measureText(text), at = { left: 0, start: 0, center: 0.5, right: 1, end: 1 }[this.textAlign] ?? 0;
    const list = w.drawn.get(c) ?? w.drawn.set(c, []).get(c);
    const up = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent, down = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
    list.push({ text: String(text), font: this.font, ink: String(inkOf(this)), alpha: this.globalAlpha, m: this.getTransform(), box: [x - m.width * at, y - up, m.width, up + down] });
    return undefined;
  };
  CanvasRenderingContext2D.prototype.fillText = note(fillText, (c) => c.fillStyle);
  CanvasRenderingContext2D.prototype.strokeText = note(strokeText, (c) => c.strokeStyle);
  // a new picture begins when the whole of the canvas is wiped, or its size is set
  CanvasRenderingContext2D.prototype.clearRect = function (x, y, cw, ch) {
    const t = this.getTransform();
    if (cw * t.a >= this.canvas.width * 0.95 && ch * t.d >= this.canvas.height * 0.95) w.drawn.delete(this.canvas);
    return clearRect.call(this, x, y, cw, ch);
  };
  for (const side of ['width', 'height']) {
    const { get, set } = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, side);
    Object.defineProperty(HTMLCanvasElement.prototype, side, { get, set(v) { w.drawn.delete(this); set.call(this, v); } });
  }
};

/** The measure, as `window.__text.*`. */
export const IN_PAGE = () => {
  const w = window.__text;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const seen = new Map();
  /** Any colour of CSS as [r, g, b, a]: painted, because `oklch(…)` comes back from the browser as it was written. */
  const rgba = (c) => {
    if (seen.has(c)) return seen.get(c);
    cx.globalCompositeOperation = 'copy';
    cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    // the alpha as it is written, where it can be read: a picture keeps only 255 steps of it, and rounds the colour with it
    const said = /^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(c);
    const out = said ? [+said[1], +said[2], +said[3], said[4] === undefined ? 1 : +said[4] / (said[5] ? 100 : 1)] : [d[0], d[1], d[2], d[3] / 255];
    seen.set(c, out);
    return out;
  };
  w.rgba = rgba;

  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TITLE', 'DESC', 'METADATA', 'DEFS', 'OPTION']);
  const say = (s) => s.replace(/\s+/g, ' ').trim();
  const nameOf = (el) => {
    const one = (e) => {
      const c = typeof e.className === 'string' ? e.className : e.className?.baseVal ?? '';
      return e.tagName.toLowerCase() + (c.trim() ? `.${c.trim().split(/\s+/).slice(0, 2).join('.')}` : '');
    };
    return [el.parentElement, el].filter(Boolean).map(one).join(' > ');
  };

  // the glyphs away, and the page at its full length, with what is folded in it laid open: one picture then holds
  // all of it, and every other box, line and drawing stays as it is. An svg text goes by a filter, because its fill is still to be read
  const away = new CSSStyleSheet();
  away.replaceSync(`*, *::before, *::after, *::placeholder, *::marker {
      -webkit-text-fill-color: transparent !important; -webkit-text-stroke-color: transparent !important;
      text-shadow: none !important; text-decoration-color: transparent !important; caret-color: transparent !important; transition: none !important; }
    svg text { filter: opacity(0) !important; }
    * { content-visibility: visible !important; }
    details::details-content { content-visibility: visible !important; block-size: auto !important; }
    .art { height: auto !important; min-height: 100vh; overflow: visible !important; }
    .art-stage { height: auto !important; min-height: 100vh; }
    .main { height: auto !important; overflow: visible !important; }`);

  /** What an element does to all that stands in it: its opacity, its scale, and how it cuts. */
  let known = new Map();
  const about = (el) => {
    if (!el || el === document.documentElement) return { op: 1, sx: 1, sy: 1, clips: [], bar: null, off: false };
    if (known.has(el)) return known.get(el);
    const up = about(el.parentElement), cs = getComputedStyle(el);
    const out = { op: up.op * parseFloat(cs.opacity), sx: up.sx, sy: up.sy, clips: up.clips, bar: up.bar, off: up.off || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true' };
    if (cs.transform !== 'none' && !(el instanceof SVGElement && el.ownerSVGElement)) {
      const m = new DOMMatrix(cs.transform);
      out.sx *= Math.hypot(m.a, m.b); out.sy *= Math.hypot(m.c, m.d);
    }
    const inSvg = el instanceof SVGElement && el.ownerSVGElement;
    const cut = !inSvg && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible');
    const inset = cs.clipPath !== 'none' && /^inset\((\d+)%/.exec(cs.clipPath);
    if (cut || inset) out.clips = [...up.clips, { el, gone: Boolean(inset && +inset[1] >= 50), x: cs.overflowX, y: cs.overflowY }];
    if (cs.position === 'fixed' || cs.position === 'sticky') out.bar = el;
    known.set(el, out);
    return out;
  };

  /** Where the parts of a text stand on the page, less what is cut away. `by`: the box that has to be scrolled to show the rest. */
  const shown = (rects, a) => {
    const boxes = [], de = document.documentElement, wide = Math.max(de.scrollWidth, innerWidth) - scrollX, high = Math.max(de.scrollHeight, innerHeight) - scrollY;
    let by = null;
    for (const r of rects) {
      if (r.width < 1 || r.height < 1) continue;
      let l = Math.max(r.left, -scrollX), t = Math.max(r.top, -scrollY), ri = Math.min(r.right, wide), b = Math.min(r.bottom, high);
      for (let i = a.clips.length - 1; i >= 0; i--) {
        const c = a.clips[i];
        if (c.gone) return { boxes: [], by: null };
        const q = c.el.getBoundingClientRect(), cut = [l, t, ri, b];
        if (c.x !== 'visible') { l = Math.max(l, q.left + c.el.clientLeft); ri = Math.min(ri, q.right); }
        if (c.y !== 'visible') { t = Math.max(t, q.top + c.el.clientTop); b = Math.min(b, q.bottom); }
        if ((/auto|scroll/.test(c.x) && (l - cut[0] > 1 || cut[2] - ri > 1)) || (/auto|scroll/.test(c.y) && (t - cut[1] > 1 || cut[3] - b > 1))) by ??= { el: c.el, r };
      }
      if (ri - l >= 1.5 && b - t >= 1.5) boxes.push([l, t, ri, b]);
    }
    return { boxes, by };
  };

  const range = document.createRange();
  /** Every text under `root` as { el, kind, text, rects() }. */
  const texts = (root) => {
    const out = [], owners = new Map();
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!el || !/\S/.test(n.data) || SKIP.has(el.tagName) || el.closest('noscript, defs, [hidden]:not([hidden="until-found"])')) continue;
      if (owners.has(el)) owners.get(el).push(n); else owners.set(el, [n]);
    }
    for (const [el, ns] of owners) {
      const svg = el instanceof SVGElement;
      out.push({ el, kind: svg ? 'svg' : 'text', text: say(ns.map((n) => n.data).join('')), rects: () => ns.flatMap((n) => { range.selectNodeContents(n); return [...range.getClientRects()]; }) });
    }
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (el instanceof SVGElement || SKIP.has(el.tagName)) continue;
      for (const side of ['::before', '::after']) {
        const c = getComputedStyle(el, side).content;
        if (!c || c === 'none' || c === 'normal' || c === '""') continue;
        const text = say(c.replace(/^"|"$/g, '').replace(/"\s*"/g, ''));
        if (!text || text.startsWith('url(')) continue;
        out.push({ el, kind: side, text, rects: () => [el.getBoundingClientRect()] });
      }
      if ((el.tagName === 'INPUT' && !/^(radio|checkbox|range|color|hidden|button|submit)$/.test(el.type)) || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
        const text = el.tagName === 'SELECT' ? el.selectedOptions[0]?.textContent : el.value;
        if (text) out.push({ el, kind: 'value', text: say(text), rects: () => [el.getBoundingClientRect()] });
        else if (el.placeholder) out.push({ el, kind: 'placeholder', text: say(el.placeholder), rects: () => [el.getBoundingClientRect()] });
      }
    }
    for (const [c, list] of w.drawn) {
      if (!c.isConnected || !root.contains(c)) continue;
      for (const d of list) if (/\S/.test(d.text)) out.push({ el: c, kind: 'canvas', text: say(d.text), d, rects: () => {
        const q = c.getBoundingClientRect(), kx = q.width / c.width, ky = q.height / c.height;
        const a = new DOMPoint(d.box[0], d.box[1]).matrixTransform(d.m), b = new DOMPoint(d.box[0] + d.box[2], d.box[1] + d.box[3]).matrixTransform(d.m);
        return [new DOMRect(q.left + Math.min(a.x, b.x) * kx, q.top + Math.min(a.y, b.y) * ky, Math.abs(b.x - a.x) * kx, Math.abs(b.y - a.y) * ky)];
      } });
    }
    return out;
  };

  /** The size on the screen, the weight and the ink of a text. */
  const look = (t) => {
    const a = about(t.el);
    if (t.kind === 'canvas') {
      const q = t.el.getBoundingClientRect(), m = t.d.m, k = Math.min((Math.hypot(m.a, m.b) * q.width) / t.el.width, (Math.hypot(m.c, m.d) * q.height) / t.el.height);
      const f = /(?:^|\s)(\d{3}|bold)?\s*([\d.]+)px/.exec(t.d.font), ink = rgba(t.d.ink);
      return { fs: +f[2] * k, bold: f[1] === 'bold' || +f[1] >= 700, ink: [ink[0], ink[1], ink[2], ink[3] * t.d.alpha * a.op], off: a.off };
    }
    const cs = getComputedStyle(t.el, t.kind.startsWith('::') ? t.kind : t.kind === 'placeholder' ? '::placeholder' : null);
    const bold = +cs.fontWeight >= 700;
    if (t.kind === 'svg') {
      const m = t.el.getScreenCTM?.();
      const k = m ? Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) : 1;
      const line = cs.fill === 'none', ink = rgba(line ? cs.stroke : cs.fill), o = parseFloat(line ? cs.strokeOpacity : cs.fillOpacity);
      return { fs: parseFloat(cs.fontSize) * k, bold, ink: [ink[0], ink[1], ink[2], ink[3] * o * a.op], off: a.off };
    }
    const own = t.kind.startsWith('::') || t.kind === 'placeholder' ? parseFloat(cs.opacity) : 1;
    const ink = rgba(cs.color);
    return { fs: parseFloat(cs.fontSize) * Math.min(a.sx, a.sy), bold, ink: [ink[0], ink[1], ink[2], ink[3] * a.op * own], off: a.off || t.el.matches(':disabled') };
  };

  let left = [], bars = [], opened = [];

  /** Lay the page out for its picture. It stays so until `shut`, through a change of the theme too. */
  w.lay = () => {
    if (document.adoptedStyleSheets.includes(away)) return;
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, away];
    const all = [...document.body.querySelectorAll('*')], stays = all.filter((e) => /fixed|sticky/.test(getComputedStyle(e).position));
    // a box that scrolls up and down is opened to its full length, unless it stays in its place itself
    opened = all.filter((e) => e.clientHeight && e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY) && !stays.some((b) => b.contains(e))).map((e) => [e, e.getAttribute('style')]);
    for (const [e] of opened) for (const [k, v] of [['max-height', 'none'], ['height', 'auto']]) e.style.setProperty(k, v, 'important');
  };
  w.shut = () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== away);
    for (const [e, was] of opened) if (was === null) e.removeAttribute('style'); else e.setAttribute('style', was);
    opened = [];
  };

  /** The texts that can be seen now, taken off the list: all of the page but what has to be scrolled inside it, or lies under a bar. */
  const take = (last) => {
    known = new Map();
    const over = bars.map((el) => ({ el, r: el.getBoundingClientRect(), cs: getComputedStyle(el) })).filter(({ r, cs }) => r.width > 0 && r.height > 0 && cs.visibility === 'visible' && cs.pointerEvents !== 'none');
    const out = [], rest = [], unseen = [];
    for (const t of left) {
      const pass = (why) => unseen.push({ why, text: t.text.slice(0, 60), at: nameOf(t.el) });
      if (!t.el.isConnected) { pass('gone'); continue; }
      const a = about(t.el), rects = getComputedStyle(t.el).visibility === 'visible' && a.op >= 0.01 ? t.rects() : [];
      if (!rects.some((r) => r.width >= 1 && r.height >= 1)) { pass('not shown'); continue; }
      const { boxes, by } = shown(rects, a);
      const under = over.some(({ el, r: q }) => !el.contains(t.el) && !t.el.contains(el) && boxes.some(([l, tp, r, b]) => l < q.right - 1 && r > q.left + 1 && tp < q.bottom - 1 && b > q.top + 1));
      if ((by && !t.tried) || (under && !last)) { t.by = by; rest.push(t); continue; }
      if (!boxes.length || under) { pass(under ? 'covered' : 'cut away'); continue; }
      const l = look(t);
      if (l.ink[3] < 0.01) { pass('no ink'); continue; }
      out.push({ kind: t.kind, text: t.text.slice(0, 80), at: nameOf(t.el), ...l, boxes: boxes.slice(0, 60).map(([x, y, r, b]) => [x + scrollX, y + scrollY, r + scrollX, b + scrollY]), whole: t.kind.startsWith('::') || t.kind === 'value' || t.kind === 'placeholder' });
    }
    left = rest;
    return { out, unseen };
  };

  /** The n-th look at the page: from its top, from its end, where a bar covers something else, and then with each
      box that scrolls inside the page moved on to the first text that it still hides. Nothing when all is seen. */
  w.look = (n, sel) => {
    const de = document.documentElement, to = (top) => scrollTo({ top, behavior: 'instant' });
    if (n === 0) {
      const root = sel ? document.querySelector(sel) : document.body;
      if (!root) return { out: [], unseen: [], none: true };
      w.lay();
      to(0);
      bars = [...document.body.querySelectorAll('*')].filter((e) => /fixed|sticky/.test(getComputedStyle(e).position));
      left = texts(root);
    } else if (!left.length) return null;
    else if (n === 1) to(de.scrollHeight);
    else {
      const moved = new Set();
      for (const t of left) {
        const { el, r } = t.by ?? {};
        if (!el || moved.has(el)) continue;
        moved.add(el);
        t.tried = true;
        const q = el.getBoundingClientRect();
        el.scrollBy({ left: r.left - q.left - 12, top: r.top - q.top - 12, behavior: 'instant' });
      }
      to(n % 2 ? de.scrollHeight : 0);
    }
    return take(n > 0 && !left.some((t) => t.by && !t.tried));
  };

  /** The page has begun, nothing of it is loading, and it has said the same for three frames with nothing left to do. */
  w.still = () => new Promise((done, fail) => {
    const end = w.now() + 15_000, de = document.documentElement;
    let last = '', same = 0;
    const look = () => {
      const now = `${document.body.textContent.length} ${document.getElementsByTagName('*').length} ${document.querySelector('.main')?.scrollHeight ?? 0}`;
      const begun = de.dataset.boot === 'ok' && document.querySelector('main') && !document.querySelector('main .route-loading') && document.fonts.status === 'loaded' && !de.hasAttribute('data-vt');
      same = begun && now === last ? same + 1 : 0;
      last = now;
      if (same >= 3) done();
      else if (w.now() > end) fail(new Error(`the page does not come to rest: boot ${de.dataset.boot}, loading ${Boolean(document.querySelector('main .route-loading'))}, fonts ${document.fonts.status}`));
      else w.frame(() => w.idle(look, { timeout: 200 }));
    };
    look();
  });

  const until = (f, what) => new Promise((done, fail) => {
    const end = w.now() + 5_000;
    const look = () => { const v = f(); if (v) done(v); else if (w.now() > end) fail(new Error(`waited in vain for ${what}`)); else w.frame(look); };
    look();
  });
  w.until = until;
  /** Another theme on the open page, by the control that a reader has for it. */
  w.theme = async (name) => {
    const de = document.documentElement;
    if (de.dataset.theme === name) return name;
    const button = document.querySelector('[data-testid="design-panel-trigger"]');
    if (button.getAttribute('aria-expanded') !== 'true') button.click();
    const at = ['classic', 'phosphor', 'indigo'].indexOf(name);
    const radio = await until(() => document.querySelectorAll('[data-testid="theme-toggle"] input')[at], 'the design panel');
    radio.click();
    await until(() => de.dataset.theme === name && !de.hasAttribute('data-vt'), `the theme ${name}`);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await until(() => button.getAttribute('aria-expanded') === 'false', 'the design panel to close');
    button.blur();
    return name;
  };
};

/* ── the picture ───────────────────────────────────────────────────────── */

const unzip = promisify(inflate);

/** A PNG of the browser as { w, h, n, px }, `n` bytes to a pixel. */
export async function png(buf) {
  let at = 8, w = 0, h = 0, n = 0;
  const parts = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at), type = buf.toString('latin1', at + 4, at + 8), from = at + 8;
    if (type === 'IHDR') {
      w = buf.readUInt32BE(from); h = buf.readUInt32BE(from + 4);
      if (buf[from + 8] !== 8 || ![2, 6].includes(buf[from + 9]) || buf[from + 12]) throw new Error('a PNG of another kind');
      n = buf[from + 9] === 6 ? 4 : 3;
    } else if (type === 'IDAT') parts.push(buf.subarray(from, from + len));
    at = from + len + 4;
  }
  const raw = await unzip(Buffer.concat(parts)), row = w * n, px = new Uint8Array(row * h);
  // each row says how it was written: as it is, or less what is left of it, above it, or both
  for (let y = 0, s = 0, d = 0; y < h; y++, d += row) {
    const f = raw[s++], end = d + row;
    let i = d;
    if (f === 0) px.set(raw.subarray(s, s + row), d);
    else if (f === 1) { for (; i < d + n; i++) px[i] = raw[s + i - d]; for (; i < end; i++) px[i] = raw[s + i - d] + px[i - n]; }
    else if (f === 2) for (; i < end; i++) px[i] = raw[s + i - d] + (y ? px[i - row] : 0);
    else for (; i < end; i++) {
      const a = i >= d + n ? px[i - n] : 0, b = y ? px[i - row] : 0, c = y && i >= d + n ? px[i - row - n] : 0, e = a + b - c;
      const pa = Math.abs(e - a), pb = Math.abs(e - b), pc = Math.abs(e - c);
      px[i] = raw[s + i - d] + (f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
    }
    s += row;
  }
  return { w, h, n, px };
}

/** The pictures are taken at half the size: what is behind a text is seen as well, for a quarter of the time. Each
    begins on an even pixel, so a thin line comes out the same in all of them. */
const K = 0.5;

const LIN = Float64Array.from({ length: 256 }, (_, v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
const lin = (v) => { const i = Math.floor(v); return i >= 255 ? LIN[255] : LIN[i] + (LIN[i + 1] - LIN[i]) * (v - i); };
/** The relative luminance of WCAG 2. */
export const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** The contrast of `ink` over the picture in `boxes`: the worst em of it, and what is behind that one. */
export function contrast(pic, { boxes, ink, fs, whole }, dx = 0, dy = 0) {
  const [r, g, b, a] = ink;
  let worst = Infinity, behind = null;
  for (const [l0, t0, r0, b0] of boxes) {
    const l = Math.max(0, (l0 - dx) * K), t = Math.max(0, (t0 - dy) * K), ri = Math.min(pic.w, (r0 - dx) * K), bo = Math.min(pic.h, (b0 - dy) * K);
    if (ri - l < 0.5 || bo - t < 0.5) continue;
    // of a mark whose own place is not known, the middle of what holds it
    const cells = whole ? 1 : Math.max(1, Math.round((ri - l) / (Math.max(8, fs) * K))), cw = (ri - l) / cells, top = t + (bo - t) * 0.2, high = (bo - t) * 0.6;
    for (let c = 0; c < cells; c++) {
      const got = [];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
        const x = Math.min(pic.w - 1, Math.floor(l + cw * (c + (i + 0.5) / 6))), y = Math.min(pic.h - 1, Math.floor(top + (high * (j + 0.5)) / 4)), o = (y * pic.w + x) * pic.n;
        got.push([lum(pic.px[o], pic.px[o + 1], pic.px[o + 2]), pic.px[o], pic.px[o + 1], pic.px[o + 2]]);
      }
      got.sort((x, y) => x[0] - y[0]);
      const m = got[got.length >> 1];
      const v = ratio(lum(r * a + m[1] * (1 - a), g * a + m[2] * (1 - a), b * a + m[3] * (1 - a)), m[0]);
      if (v < worst) { worst = v; behind = [m[1], m[2], m[3]]; }
    }
  }
  return { ratio: worst === Infinity ? null : worst, behind };
}

/* ── the walk ──────────────────────────────────────────────────────────── */

export const THEMES = ['classic', 'indigo', 'phosphor'];
export const WIDTHS = [1440, 390];

/** A page to measure on: the feeds answered, the clock pinned, no motion, no cold boot. */
export async function openContext(browser, width, { failed = false, height = width < 700 ? 844 : 900, coldBoot = false, motion = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width < 700, isMobile: width < 700, reducedMotion: motion ? 'no-preference' : 'reduce' });
  if (!coldBoot) await ctx.addInitScript(() => { window.__XMR_COLDBOOT__ = 'off'; });
  await ctx.addInitScript(BEFORE);
  await ctx.route('**/api/**', feeds({ failed }));
  const page = await ctx.newPage(), open = new Set(), asked = { n: 0 };
  page.on('request', (r) => { asked.n++; open.add(r); });
  for (const e of ['requestfinished', 'requestfailed']) page.on(e, (r) => open.delete(r));
  await page.clock.setFixedTime(NOW);
  return { ctx, page, cdp: await ctx.newCDPSession(page), open, asked, width, height };
}

/** The page is at rest: all that it asked for has come, one answer after the other, and it shows it. */
export async function rest({ page, open, asked }) {
  for (let i = 0; i < 40; i++) {
    const n = asked.n;
    await page.evaluate(() => window.__text.still());
    if (!open.size && asked.n === n) return;
  }
  throw new Error(`the page asks without an end: ${[...open].map((r) => r.url()).join(' ').slice(0, 200)}`);
}

export async function visit(p, base, address) {
  await p.page.goto(base + address, { waitUntil: 'domcontentloaded' });
  await p.page.evaluate(IN_PAGE);
  await rest(p);
}

/** As much of a page as goes into one picture. */
const TILE = 16_000;

/** Every text under `sel`, or on the whole page, measured in the theme that it has. */
export async function measure({ page, cdp }, sel = null) {
  const texts = [], unseen = [];
  let shots = 0;
  for (let n = 0; n < 60; n++) {
    const s = await page.evaluate(([i, q]) => window.__text.look(i, q), [n, sel]);
    if (!s) break;
    if (s.none) throw new Error(`nothing here is ${sel}`);
    unseen.push(...s.unseen);
    s.out.sort((a, b) => a.boxes[0][1] - b.boxes[0][1]);
    while (s.out.length) {
      const from = s.out[0].boxes[0][1], here = [], rest = [];
      for (const t of s.out) (!here.length || Math.max(...t.boxes.map((b) => b[3])) < from + TILE ? here : rest).push(t);
      s.out = rest;
      const of = (i, f) => f(...here.map((t) => f(...t.boxes.map((b) => b[i])))), x = Math.floor(of(0, Math.min) / 2) * 2, y = Math.floor(of(1, Math.min) / 2) * 2;
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: true, clip: { x, y, width: Math.ceil(of(2, Math.max)) - x + 1, height: Math.ceil(of(3, Math.max)) - y + 1, scale: K } });
      const pic = await png(Buffer.from(data, 'base64'));
      shots++;
      for (const { boxes, whole, ...t } of here) texts.push({ ...t, x: Math.round(boxes[0][0]), y: Math.round(boxes[0][1]), ...contrast(pic, { boxes, whole, ...t }, x, y) });
    }
  }
  return { texts, unseen, shots };
}

/** What a text has to reach. */
export const large = (t) => t.fs >= 24 || (t.fs >= 18.66 && t.bold);
export const needs = (t) => (large(t) || t.off ? 3 : 4.5);
export const small = (t) => t.fs < 12 - 0.01;
export const faint = (t) => t.ratio !== null && t.ratio < needs(t) - 0.005;
