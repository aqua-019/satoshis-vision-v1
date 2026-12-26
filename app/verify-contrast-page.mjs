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
     · a filter, a mask or a blend changes the ink in a way that is not worked out here: `odd` says so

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

/** An address that no page has. */
export const NOWHERE = '/no-such-page';
/** Every address of the site, from the lists that the site itself is made from: the routes, and what the menu
    leads to, which has each tab, simulator and protocol page. One transaction, and three addresses that lead nowhere. */
export function addresses() {
  const menu = IA.flatMap((s) => s.cols.flatMap((c) => c.items.map((i) => i.p)));
  return [...new Set([...ROUTES, ...menu.map((p) => p.split('#')[0]), `${R.LIVE_MEMPOOL}/tx/${id(1)}`, `${R.LEARN_SIM}?p=none`, `${R.FUTURE_PROTOCOL}?p=none`, NOWHERE])];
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

/** Every feed of the site. As long as `failed()` says so, none of them answers. */
export function feeds(failed = () => false) {
  const mempool = handler(world({ long: 100, answer: { receive_time_source: 'first_seen' } }));
  return (route) => {
    const u = new URL(route.request().url()), p = u.pathname, q = u.searchParams;
    const json = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) }).catch(() => {});
    if (failed()) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"no"}' }).catch(() => {});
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

/** Before the page's own script: what makes one run like the next, and the texts that are put on a canvas. */
const BEFORE = () => {
  const w = (window.__text = { drawn: new Map() });
  // the browser's own clock, for what waits in here: the page's may be held
  w.now = performance.now.bind(performance);
  w.frame = requestAnimationFrame.bind(window);
  w.idle = requestIdleCallback.bind(window);
  // what a simulator leaves to chance comes out the same each time
  let last = 1;
  Math.random = () => (last = (last * 48_271) % 2_147_483_647) / 2_147_483_647;
  // another theme or page is there at once, as in a browser that knows no view transitions
  delete Document.prototype.startViewTransition;
  // for a picture of all of it the window is as large as the page: what watches the window hears of it afterwards, if it
  // still watches
  const Watch = IntersectionObserver;
  window.IntersectionObserver = class extends Watch {
    constructor(tell, how) { super((list, me) => { if (w.held) w.held.push(() => me.done || tell(list, me)); else tell(list, me); }, how); }
    observe(e) { this.done = false; super.observe(e); }
    disconnect() { this.done = true; super.disconnect(); }
  };
  w.tell = () => { const all = w.held ?? []; w.held = null; for (const f of all) f(); };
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

  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'title', 'desc', 'metadata', 'defs', 'OPTION']);
  const say = (s) => s.replace(/\s+/g, ' ').trim();
  const nameOf = (el) => {
    const one = (e) => {
      const c = typeof e.className === 'string' ? e.className : e.className?.baseVal ?? '';
      return e.tagName.toLowerCase() + (c.trim() ? `.${c.trim().split(/\s+/).slice(0, 2).join('.')}` : '');
    };
    return [el.parentElement, el].filter(Boolean).map(one).join(' > ');
  };

  // the glyphs away: every other box, line and drawing stays as it is. An svg text is cut to nothing, because its fill is still to be read
  const away = new CSSStyleSheet();
  away.replaceSync(`*, *::before, *::after, *::placeholder, *::marker {
      -webkit-text-fill-color: transparent !important; -webkit-text-stroke-color: transparent !important;
      text-shadow: none !important; text-decoration-color: transparent !important; caret-color: transparent !important; transition: none !important; }
    svg text { clip-path: polygon(0 0) !important; }
    * { scroll-snap-type: none !important; }
    [data-text-aside] { opacity: 0 !important; }`);
  // the page at its full length, with what is folded in it laid open: one picture then holds all of it
  const long = new CSSStyleSheet();
  long.replaceSync(`* { content-visibility: visible !important; }
    details::details-content { content-visibility: visible !important; block-size: auto !important; }
    @media (min-width: 769px) {
      .art { height: auto !important; min-height: 100vh; overflow: visible !important; }
      .art-stage { height: auto !important; min-height: 100vh; }
      .main { height: auto !important; overflow: visible !important; }
    }`);

  /** Does this filter change the ink itself? One that lays the sharp picture on top of a blurred one is a glow. */
  const changes = (filter) => {
    if (filter === 'none') return false;
    if (/\bblur\((?!0(?:px)?\))|\b(?:brightness|contrast|grayscale|hue-rotate|invert|opacity|saturate|sepia)\(/.test(filter)) return true;
    const last = document.getElementById(/url\("?#([^")]+)/.exec(filter)?.[1])?.lastElementChild;
    return Boolean(last?.parentElement.querySelector('feGaussianBlur')) && ![last, ...last.children].some((e) => [e.getAttribute('in'), e.getAttribute('in2')].includes('SourceGraphic') && e.tagName !== 'feGaussianBlur');
  };

  /** What an element does to all that stands in it: its opacity, its scale, how it cuts, and what leaves its ink unknown. */
  let known = new Map();
  const about = (el) => {
    if (!el || el === document.documentElement) return { op: 1, sx: 1, sy: 1, clips: [], off: false, odd: '' };
    if (known.has(el)) return known.get(el);
    const up = about(el.parentElement), cs = getComputedStyle(el);
    const out = { op: up.op * parseFloat(cs.opacity), sx: up.sx, sy: up.sy, clips: up.clips, off: up.off || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true', odd: up.odd || (changes(cs.filter) ? 'filtered' : cs.maskImage !== 'none' ? 'masked' : cs.mixBlendMode !== 'normal' ? 'blended' : '') };
    if (cs.scale !== 'none') { const [x, y = x] = cs.scale.split(' ').map(Number); out.sx *= x; out.sy *= y; }
    if (cs.transform !== 'none' && !(el instanceof SVGElement && el.ownerSVGElement)) {
      const m = new DOMMatrix(cs.transform);
      out.sx *= Math.hypot(m.a, m.b); out.sy *= Math.hypot(m.c, m.d);
    }
    const inSvg = el instanceof SVGElement && el.ownerSVGElement;
    const cut = !inSvg && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible');
    const inset = cs.clipPath !== 'none' && /^inset\((\d+)%/.exec(cs.clipPath);
    if (cut || inset) out.clips = [...up.clips, { el, gone: Boolean(inset && +inset[1] >= 50), x: cs.overflowX, y: cs.overflowY }];
    known.set(el, out);
    return out;
  };

  /** Is this box itself out of sight, in one that cannot be scrolled? */
  const lost = (el) => {
    const q = el.getBoundingClientRect(), stays = (o) => /hidden|clip/.test(o);
    return about(el.parentElement).clips.some((c) => {
      const o = c.el.getBoundingClientRect();
      return c.gone || (stays(c.x) && Math.min(q.right, o.right) - Math.max(q.left, o.left) < 2) || (stays(c.y) && Math.min(q.bottom, o.bottom) - Math.max(q.top, o.top) < 2);
    });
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
        if ((/auto|scroll/.test(c.x) && (l - cut[0] > 1 || cut[2] - ri > 1)) || (/auto|scroll/.test(c.y) && (t - cut[1] > 1 || cut[3] - b > 1))) by ??= c.el;
      }
      if (ri - l >= 1.5 && b - t >= 1.5) boxes.push([l, t, ri, b]);
    }
    return { boxes, by: by && !lost(by) ? by : null };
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
    const mark = t.kind.startsWith('::'), own = (mark || t.kind === 'placeholder' ? parseFloat(cs.opacity) : 1) * a.op;
    const ink = rgba(cs.color), on = rgba(cs.backgroundColor);
    // where in its box a mark stands is not known, so a ground of its own is not looked for in the picture
    return { fs: parseFloat(cs.fontSize) * Math.min(a.sx, a.sy) * (t.el.currentCSSZoom ?? 1), bold, ink: [ink[0], ink[1], ink[2], ink[3] * own], ...(mark && on[3] > 0 && { on: [on[0], on[1], on[2], on[3] * own] }), off: a.off || t.el.matches(':disabled') };
  };

  /** Does the head of the panel say it too, what a decoration in that panel says? As a text of its own: a sentence
      in which the word only happens to stand tells nobody anything. */
  const again = (t) => {
    const only = (x) => x.toLowerCase().replace(/[^a-z]/g, ''), head = t.el.closest('.panel')?.querySelector('.panel-h');
    const walk = head && document.createTreeWalker(head, NodeFilter.SHOW_TEXT);
    for (let n = walk?.nextNode(); n; n = walk.nextNode()) if (only(n.data) === only(t.text) && n.parentElement.getClientRects().length) return true;
    return false;
  };

  let turns = [], left = [], undo = [], stuck = [], through = new Set(), spot = new Map(), within;
  const styled = (e, set) => {
    const was = e.getAttribute('style');
    undo.push(() => (was === null ? e.removeAttribute('style') : e.setAttribute('style', was)));
    for (const [k, v] of Object.entries(set)) e.style.setProperty(k, v, 'important');
  };

  /** Lay the page out for its picture: true when that has moved it. It stays so until `shut`, through a change of the
      theme too. When something has been `opened` on it, everything stays where it is. */
  w.lay = (open) => {
    if (document.adoptedStyleSheets.includes(away)) return false;
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, away, ...(open ? [] : [long])];
    if (open) return false;
    // a panel that a button shows and hides
    for (const b of document.querySelectorAll('main [aria-expanded="false"][aria-controls]')) {
      const e = document.getElementById(b.getAttribute('aria-controls'));
      if (e?.hidden) { e.hidden = false; undo.push(() => { e.hidden = true; }); }
    }
    const all = [...document.body.querySelectorAll('*')], fixed = all.filter((e) => getComputedStyle(e).position === 'fixed');
    // what sticks to an edge of the window as the page goes by stands in its own place
    for (const e of all) if (getComputedStyle(e).position === 'sticky') { styled(e, { position: 'relative', inset: 'auto' }); stuck.push(e); }
    // a box that scrolls up and down is opened to its full length
    for (const e of all) if (e.clientHeight && e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY) && ![...fixed, ...stuck].some((b) => b.contains(e))) styled(e, { 'max-height': 'none', height: 'auto' });
    return true;
  };
  const back = () => { for (const e of document.querySelectorAll('[data-text-aside]')) e.removeAttribute('data-text-aside'); };
  w.shut = () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== away && s !== long);
    back();
    for (const f of undo.reverse()) f();
    undo = []; stuck = [];
  };

  /** Does `bar` lie over `el` somewhere? One that no pointer finds is a veil. */
  const over = (bar, el) => {
    const q = bar.getBoundingClientRect(), r = el.getBoundingClientRect(), l = Math.max(q.left, r.left, 0), t = Math.max(q.top, r.top, 0), ri = Math.min(q.right, r.right, innerWidth), b = Math.min(q.bottom, r.bottom, innerHeight);
    if (ri - l < 1 || b - t < 1) return false;
    const all = document.elementsFromPoint((l + ri) / 2, (t + b) / 2), at = all.findIndex((e) => e === el || el.contains(e)), on = all.findIndex((e) => bar.contains(e));
    return on >= 0 && (at < 0 || on < at);
  };

  /** What can be seen now of the texts that are on the list. Those stay on it that a box has to be scrolled for. */
  const take = () => {
    known = new Map();
    const out = [], rest = [], unseen = [];
    for (const t of left) {
      const pass = (why) => { if (!t.seen) unseen.push({ why, text: t.text.slice(0, 60), at: nameOf(t.el) }); };
      if (!t.el.isConnected) { pass('gone'); continue; }
      const a = about(t.el), rects = getComputedStyle(t.el).visibility === 'visible' && a.op >= 0.01 ? t.rects() : [];
      if (!rects.some((r) => r.width >= 1 && r.height >= 1)) { pass('not shown'); continue; }
      const { boxes, by } = shown(rects, a);
      if (boxes.length) {
        const l = look(t);
        if (l.ink[3] < 0.01) { pass('no ink'); continue; }
        t.seen = true;
        out.push({ id: t.id, kind: t.kind, text: t.text.slice(0, 80), at: nameOf(t.el), ...l, odd: a.odd, ...(t.el.closest('[data-decorative]') && { decor: true, again: again(t) }), ...(t.el.closest('[data-past]') && { past: true }), boxes: boxes.slice(0, 60).map(([x, y, r, b]) => [x + scrollX, y + scrollY, r + scrollX, b + scrollY]), whole: t.kind.startsWith('::') || t.kind === 'value' || t.kind === 'placeholder' });
      }
      if (by) rest.push(Object.assign(t, { by })); else if (!t.seen) pass('cut away');
    }
    left = rest;
    return { out, unseen };
  };

  /** All that scrolls inside the page one window further, line by line. A box waits for those in it, and when it has
      moved they begin again. False when each has been through. */
  const further = () => {
    const moved = [], deep = (e) => { let n = 0; for (let p = e; p; p = p.parentElement) n++; return n; };
    for (const e of [...new Set(left.map((t) => t.by))].sort((a, b) => deep(b) - deep(a))) {
      if (through.has(e) || moved.some((o) => e.contains(o))) continue;
      const cs = getComputedStyle(e), room = (o, all, own) => (/auto|scroll/.test(o) ? all - own : 0);
      const [x, y] = spot.get(e) ?? [0, 0], wide = room(cs.overflowX, e.scrollWidth, e.clientWidth), high = room(cs.overflowY, e.scrollHeight, e.clientHeight);
      const next = x < wide - 1 ? [Math.min(wide, x + e.clientWidth - 24), y] : y < high - 1 ? [0, Math.min(high, y + e.clientHeight - 40)] : null;
      if (!next) { through.add(e); continue; }
      moved.push(e);
      spot.set(e, next);
      for (const o of spot.keys()) if (o !== e && e.contains(o)) { spot.set(o, [0, 0]); through.delete(o); }
    }
    return moved.length > 0;
  };

  /** Each box that scrolls to its spot, and the page at rest with it: some scroll one of them back themselves. */
  const settle = async (moved) => {
    for (let i = 0; i < 9; i++) {
      for (const [e, [x, y]] of spot) if (Math.abs(e.scrollLeft - x) > 1 || Math.abs(e.scrollTop - y) > 1) { e.scrollTo({ left: x, top: y, behavior: 'instant' }); moved = true; }
      if (!moved) return;
      // a drawing follows the size of its box a frame later, and one that has come into view may only begin now
      await w.still();
      moved = false;
    }
    throw new Error('the page does not leave a box where it was scrolled to');
  };

  /** The n-th look, at the page or at the part of it that `sel` names: at what stays over it as it goes by, then at it
      without that, and each time at the rest of what scrolls inside it. What has been `opened` is looked at where it
      stands, and only what lies over it goes aside. */
  w.look = async (n, sel, open) => {
    let moved = false;
    w.tell();
    if (n === 0) {
      const all0 = sel ? [...document.querySelectorAll(sel)] : [document.body], roots = all0.filter((r) => !all0.some((o) => o !== r && o.contains(r)));
      if (!roots.length) return { none: true };
      moved = w.lay(open);
      if (!sel) { moved ||= scrollY > 0; scrollTo({ top: 0, behavior: 'instant' }); }
      spot = new Map();
      await settle(moved);
      // one that lies behind the page is part of its ground
      const bars = [...document.body.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return stuck.includes(e) || (/fixed|sticky/.test(cs.position) && !(cs.zIndex < 0)); });
      const all = roots.flatMap(texts).map((t, id) => Object.assign(t, { id })), on = open ? [] : all.filter((t) => bars.some((e) => e.contains(t.el)));
      turns = [{ list: on, aside: [] }, { list: all.filter((t) => !on.includes(t)), aside: open ? bars.filter((e) => !roots.some((r) => r.contains(e) || e.contains(r)) && roots.some((r) => over(e, r))) : bars }];
      within = (e) => !open || roots.some((r) => r.contains(e));
      moved = false;
    }
    for (;;) {
      if (!left.length || !further()) {
        for (const t of left) if (!t.seen) throw new Error(`nothing brings this into sight: ${t.text.slice(0, 60)}`);
        const next = turns.shift();
        if (!next) { left = []; return { out: [], unseen: [], last: true }; }
        left = next.list;
        for (const e of next.aside) e.setAttribute('data-text-aside', '');
        known = new Map(); through = new Set();
        // from its start, but for what holds an opened thing: that stays, and goes on from there
        spot = new Map(left.flatMap((t) => about(t.el).clips.filter((c) => /auto|scroll/.test(c.x + c.y)).map(({ el: e }) => [e, within(e) ? [0, 0] : [e.scrollLeft, e.scrollTop]])));
      }
      await settle(moved);
      moved = false;
      const got = take();
      if (got.out.length) w.held = [];
      const last = !left.length && !turns.length;
      if (got.out.length || got.unseen.length || last) return { ...got, last, at: [scrollX, scrollY, scrollX + innerWidth, scrollY + innerHeight] };
    }
  };

  /** The last picture has been taken: what was put aside for it is there again. */
  w.done = () => { back(); w.tell(); };

  /** The page has begun, nothing of it is loading, and it has said the same for some frames with nothing left to do:
      three while it loads, and two when only its look has changed. */
  w.still = (frames = 2) => new Promise((done, fail) => {
    const end = w.now() + 15_000, de = document.documentElement;
    let last = '', same = 0;
    const look = () => {
      const now = `${document.body.textContent.length} ${document.getElementsByTagName('*').length} ${document.querySelector('.main')?.scrollHeight ?? 0}`;
      const begun = de.dataset.boot === 'ok' && document.querySelector('main') && !document.querySelector('main .route-loading') && document.fonts.status === 'loaded';
      same = begun && now === last ? same + 1 : 0;
      last = now;
      if (same >= frames) done();
      else if (w.now() > end) fail(new Error(`the page does not come to rest: boot ${de.dataset.boot}, loading ${Boolean(document.querySelector('main .route-loading'))}, fonts ${document.fonts.status}`));
      else w.frame(() => w.idle(look, { timeout: 200 }));
    };
    look();
  });

  const until = (f, what) => new Promise((done, fail) => {
    const end = w.now() + 5_000;
    const look = () => { const v = f(); if (v) done(v); else if (w.now() > end) fail(new Error(`waited in vain for ${what}`)); else w.frame(look); };
    // a click has been answered by then
    queueMicrotask(look);
  });
  /** Another theme on the open page, by the control that a reader has for it. `stay`: that panel is left open. */
  w.theme = async (name, stay) => {
    const de = document.documentElement;
    const button = document.querySelector('[data-testid="design-panel-trigger"]');
    if ((de.dataset.theme ?? 'classic') === name) return name;
    if (button.getAttribute('aria-expanded') !== 'true') button.click();
    const at = ['classic', 'phosphor', 'indigo'].indexOf(name);
    const radio = await until(() => document.querySelectorAll('[data-testid="theme-toggle"] input')[at], 'the design panel');
    radio.click();
    await until(() => de.dataset.theme === name, `the theme ${name}`);
    if (stay) return name;
    // by its button: the Escape key would close whatever else is open
    button.click();
    await until(() => button.getAttribute('aria-expanded') === 'false', 'the design panel to close');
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
export function contrast(pic, { boxes, ink, fs, whole, on = [0, 0, 0, 0] }, dx = 0, dy = 0) {
  const [r, g, b, a] = ink, mix = (v, i) => on[i] * on[3] + v * (1 - on[3]);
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
        const px = [mix(pic.px[o], 0), mix(pic.px[o + 1], 1), mix(pic.px[o + 2], 2)];
        got.push([lum(...px), ...px]);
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

/** A page to measure on: the feeds answered, the clock pinned, no motion, no cold boot. `held`: its clock stands, and goes
    only as far as it is put. `motion`: that as well, and what moves does. */
export async function openContext(browser, width, { failed = false, height = width < 700 ? 844 : 900, coldBoot = false, motion = false, held = motion } = {}) {
  const phone = width < 700, ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone, reducedMotion: motion ? 'no-preference' : 'reduce' });
  if (!coldBoot) await ctx.addInitScript(() => { window.__XMR_COLDBOOT__ = 'off'; });
  await ctx.addInitScript(BEFORE);
  const p = { ctx, failed, width, height };
  await ctx.route('**/api/**', feeds(() => p.failed));
  const page = await ctx.newPage(), open = new Set(), asked = { n: 0 };
  page.on('request', (r) => { asked.n++; open.add(r); });
  for (const e of ['requestfinished', 'requestfailed']) page.on(e, (r) => open.delete(r));
  if (held) { await page.clock.install({ time: NOW - 60_000 }); await page.clock.pauseAt(NOW); } else await page.clock.setFixedTime(NOW);
  // twenty frames a second show the same texts as sixty, and so do they without the lights that drift behind the page
  if (motion) await page.addInitScript(() => {
    window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), 50);
    window.cancelAnimationFrame = (id) => window.clearTimeout(id);
    addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.art-canvas { display: none !important; }' })));
  });
  const cdp = await ctx.newCDPSession(page);
  await paint(Object.assign(p, { page, cdp, open, asked }), SMALL);
  return p;
}

/** Nobody watches: the window is painted at a quarter of its size, and laid out as before. The pictures keep theirs. */
const SMALL = 0.25;
const paint = async (p, scale) => {
  if (p.scale !== scale) await p.cdp.send('Emulation.setDeviceMetricsOverride', { width: p.width, height: p.height, deviceScaleFactor: 1, mobile: p.width < 700, scale });
  p.scale = scale;
};
/** A reader's pointer comes to a place of the window and stays there. For that the window is painted in full: in a small
    one the browser loses the place while it takes a picture, and what is open there closes. */
export const point = async (p, x, y) => { await paint(p, 1); await p.page.mouse.move(x - 3, y); await p.page.mouse.move(x, y); };
/** It presses there. */
export const press = async (p, x, y) => { await paint(p, SMALL); await p.page.mouse.move(x * SMALL, y * SMALL); await p.page.mouse.down(); await p.page.mouse.up(); };

/** The page is at rest: all that it asked for has come, one answer after the other, and it shows it. */
export async function rest({ page, open, asked }, frames) {
  for (let i = 0; i < 40; i++) {
    const n = asked.n;
    await page.evaluate((n) => window.__text.still(n), frames);
    if (!open.size && asked.n === n) return;
  }
  throw new Error(`the page asks without an end: ${[...open].map((r) => r.url()).join(' ').slice(0, 200)}`);
}

export async function visit(p, base, address) {
  await p.page.goto(base + address, { waitUntil: 'domcontentloaded' });
  await p.page.evaluate(IN_PAGE);
  await rest(p, 3);
}

/** No feed answers any more, and every part of the page has noticed. Its clock has to be `held`. */
export async function fail(p) {
  p.failed = true;
  // a step is longer than any wait between two questions, and each tier asks three times
  for (let i = 0; i < 4; i++) { await p.page.clock.fastForward(200_000); await rest(p, 3); }
  await p.page.waitForSelector('.degraded-banner[data-kind="degraded"]');
}

/** As much of a page as goes into one picture. */
const TILE = 16_000;

/** Every text on the page, or in the part of it that `sel` names, measured in the theme that it has. `open`: that part
    has been opened by a reader, and everything stays where it is. */
export async function measure({ page, cdp }, sel = null, open = false) {
  const found = new Map(), unseen = [];
  let shots = 0;
  for (let n = 0, last = false; !last; n++) {
    const s = await page.evaluate((x) => window.__text.look(...x), [n, sel, open]);
    if (s.none) throw new Error(`nothing here is ${sel}`);
    last = s.last;
    unseen.push(...s.unseen);
    s.out.sort((a, b) => a.boxes[0][1] - b.boxes[0][1]);
    while (s.out.length) {
      const from = s.out[0].boxes[0][1], here = [], rest = [];
      for (const t of s.out) (!here.length || Math.max(...t.boxes.map((b) => b[3])) < from + TILE ? here : rest).push(t);
      s.out = rest;
      const of = (i, f) => f(...here.map((t) => f(...t.boxes.map((b) => b[i])))), x = Math.floor(of(0, Math.min) / 2) * 2, y = Math.floor(of(1, Math.min) / 2) * 2;
      const right = Math.ceil(of(2, Math.max)) + 1, end = Math.ceil(of(3, Math.max)) + 1;
      // a picture that ends where the window does leaves the page alone: what is open under the pointer stays open
      const beyond = x < s.at[0] || y < s.at[1] || right > s.at[2] + 1 || end > s.at[3] + 1;
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: beyond, clip: { x, y, width: right - x, height: end - y, scale: K } });
      const pic = await png(Buffer.from(data, 'base64'));
      shots++;
      for (const { id, boxes, whole, ...t } of here) {
        const got = contrast(pic, { boxes, whole, ...t }, x, y), was = found.get(id);
        // of a text that more than one look saw, the worst part counts
        if (!was || was.ratio === null || (got.ratio !== null && got.ratio < was.ratio)) found.set(id, { ...t, x: Math.round(boxes[0][0]), y: Math.round(boxes[0][1]), ...got });
      }
    }
  }
  await page.evaluate(() => window.__text.done());
  return { texts: [...found.values()], unseen, shots };
}

/** What a text has to reach. */
export const large = (t) => t.fs >= 24 || (t.fs >= 18.66 && t.bold);
export const needs = (t) => (large(t) || t.off ? 3 : 4.5);
export const small = (t) => t.fs < 12 - 0.01;
export const faint = (t) => t.ratio !== null && t.ratio < needs(t) - 0.005;
