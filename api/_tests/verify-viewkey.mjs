#!/usr/bin/env node
/**
 * verify-viewkey.mjs — offline verification gate for the view-key prover and the
 * pool registry (XMRIRISH-20261221-25, Part A):
 *   api/_viewkey.js     the pure prover (Keccak-256, Ed25519, base58, tx_extra, proveCoinbase)
 *   api/_pool-keys.js   the frozen registry of pools that publish a view key
 *
 * Run (exactly as CI does, from app/):  node ../api/_tests/verify-viewkey.mjs
 *
 * Strictly offline: no browser, no network, no dependency, Node built-ins only.
 *
 * WHAT IS INDEPENDENT. Every assertion compares against an expected literal (the
 * handoff's §2 vectors, the registry's addresses) or against an oracle written in
 * THIS file and sharing no code with the module under test:
 *   keccakO   Keccak-f[1600] over BigInt lanes with typed-in round constants and
 *             rotation offsets (the module derives its own). Anchored twice: against
 *             the §2 vectors, and, with the 0x06 padding byte, against Node's own
 *             `sha3-256` on the same inputs, so its permutation is Node's.
 *   edO       Ed25519 in AFFINE coordinates with the group law as a rational
 *             function (the module uses extended coordinates). Anchored against
 *             `crypto`'s Ed25519 public keys.
 *   b58       Monero base58 encode and decode.
 * The module's own output is compared with itself only where a case says so (V8's
 * view-tag-vs-full-derivation equivalence, which is the property under test).
 *
 * NO KEY IS EVER PRINTED. The registry's view keys are read from api/_pool-keys.js
 * by require, never typed here; the test wallets' keys are seeded throwaways. Every
 * failure detail passes through `redact`, which replaces any of those 64-hex values
 * with a label, so a prover that leaks a key cannot print it in this gate's output.
 *
 * Every named case is ONE assertion whose label starts with its ID (V1..V14, and V0
 * for the registry's literal data), and a thrown error inside a case is a failure of
 * that case, never a skip. A case that asserts an ABSENCE (no proof, no leak) is
 * paired with a positive control in the same case: the same inputs, one field
 * changed, shown to PROVE.
 */

import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
import crypto from 'node:crypto';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const V = require('../_viewkey.js');
const PK = require('../_pool-keys.js');

const R = makeReporter('verify-viewkey');
const REG = PK.POOL_KEYS;

/* ── bytes, hex, seeded PRNG ───────────────────────────────────────────── */

const h2b = (h) => Uint8Array.from(h.match(/../g) || [], (x) => parseInt(x, 16));
const b2h = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const cat = (...parts) => {
  const out = [];
  for (const p of parts) for (const x of p) out.push(x);
  return Uint8Array.from(out);
};
const sameBytes = (a, b) => a !== null && b !== null && a !== undefined && b !== undefined && b2h(a) === b2h(b);
const leBig = (b) => {
  let v = 0n;
  for (let i = b.length - 1; i >= 0; i--) v = (v << 8n) | BigInt(b[i]);
  return v;
};
const bigLE32 = (v) => {
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
};

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(0x5eed1234);
const rint = (n) => Math.floor(rng() * n);
const rbytes = (n) => {
  const o = new Uint8Array(n);
  for (let i = 0; i < n; i++) o[i] = rint(256);
  return o;
};
const clone = (x) => JSON.parse(JSON.stringify(x));

/* ── oracle 1: Keccak, written independently ───────────────────────────── */

const M64 = (1n << 64n) - 1n;
const RC = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
];
/* rho offsets, lane index x + 5y */
const ROT = [
  0, 1, 62, 28, 27,
  36, 44, 6, 55, 20,
  3, 10, 43, 25, 39,
  41, 45, 15, 21, 8,
  18, 2, 61, 56, 14,
];
const rotl = (v, n) => (n === 0 ? v : ((v << BigInt(n)) | (v >> BigInt(64 - n))) & M64);

function keccakF(A) {
  for (let round = 0; round < 24; round++) {
    const C = [];
    for (let x = 0; x < 5; x++) C[x] = A[x] ^ A[x + 5] ^ A[x + 10] ^ A[x + 15] ^ A[x + 20];
    const D = [];
    for (let x = 0; x < 5; x++) D[x] = C[(x + 4) % 5] ^ rotl(C[(x + 1) % 5], 1);
    for (let i = 0; i < 25; i++) A[i] ^= D[i % 5];
    const B = new Array(25);
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = rotl(A[x + 5 * y], ROT[x + 5 * y]);
    }
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        A[x + 5 * y] = B[x + 5 * y] ^ (~B[((x + 1) % 5) + 5 * y] & M64 & B[((x + 2) % 5) + 5 * y]);
      }
    }
    A[0] ^= RC[round];
  }
}

/** The sponge, rate 136, 32-byte output. pad is the first padding byte: 0x01 Keccak, 0x06 SHA-3. */
function keccakO(msg, pad = 0x01) {
  const n = msg.length;
  const total = (Math.floor(n / 136) + 1) * 136;
  const buf = new Uint8Array(total);
  buf.set(msg, 0);
  buf[n] ^= pad;
  buf[total - 1] ^= 0x80;
  const A = new Array(25).fill(0n);
  for (let off = 0; off < total; off += 136) {
    for (let k = 0; k < 17; k++) {
      let lane = 0n;
      for (let j = 7; j >= 0; j--) lane = (lane << 8n) | BigInt(buf[off + 8 * k + j]);
      A[k] ^= lane;
    }
    keccakF(A);
  }
  const out = new Uint8Array(32);
  for (let k = 0; k < 4; k++) for (let j = 0; j < 8; j++) out[8 * k + j] = Number((A[k] >> BigInt(8 * j)) & 0xffn);
  return out;
}

/* ── oracle 2: Ed25519, affine ─────────────────────────────────────────── */

const PF = (1n << 255n) - 19n;
const LQ = (1n << 252n) + 27742317777372353535851937790883648493n;
const mdp = (x) => {
  const r = x % PF;
  return r < 0n ? r + PF : r;
};
function powm(b, e, m) {
  let r = 1n;
  b %= m;
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return r;
}
const invp = (x) => powm(mdp(x), PF - 2n, PF);
const DC = mdp(-121665n * invp(121666n));
const SQRTM1 = powm(2n, (PF - 1n) / 4n, PF);

/** x for (y, sign) from the curve equation, or null (off the curve, or x = 0 with the sign set). */
function xFromY(y, sign) {
  const y2 = (y * y) % PF;
  const u = mdp(y2 - 1n);
  const v = mdp(DC * y2 + 1n);
  const x2 = (u * invp(v)) % PF;
  let x = powm(x2, (PF + 3n) / 8n, PF);
  if ((x * x) % PF !== x2) x = (x * SQRTM1) % PF;
  if ((x * x) % PF !== x2) return null;
  if (x === 0n && sign === 1) return null;
  if (Number(x & 1n) !== sign) x = PF - x;
  return x;
}
function eadd(p, q) {
  const [x1, y1] = p;
  const [x2, y2] = q;
  const t = (((DC * x1) % PF) * x2 % PF) * y1 % PF * y2 % PF;
  return [mdp((x1 * y2 + y1 * x2) * invp(1n + t)), mdp((y1 * y2 + x1 * x2) * invp(1n - t))];
}
function emul(k, p) {
  let r = [0n, 1n];
  let q = p;
  while (k > 0n) {
    if (k & 1n) r = eadd(r, q);
    q = eadd(q, q);
    k >>= 1n;
  }
  return r;
}
const GY = mdp(4n * invp(5n));
const GO = [xFromY(GY, 0), GY];
function eenc(p) {
  const out = bigLE32(p[1]);
  if (p[0] & 1n) out[31] |= 0x80;
  return out;
}
function edec(b) {
  const sign = b[31] >> 7;
  const y = leBig(b) & ((1n << 255n) - 1n);
  if (y >= PF) return null;
  const x = xFromY(y, sign);
  return x === null ? null : [x, y];
}
const mul8 = (p) => {
  let q = p;
  for (let i = 0; i < 3; i++) q = eadd(q, q);
  return q;
};

/* ── oracle 3: Monero base58 ───────────────────────────────────────────── */

const AL = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const ENC_LEN = [0, 2, 3, 5, 6, 7, 9, 10, 11];
const DEC_LEN = { 2: 1, 3: 2, 5: 3, 6: 4, 7: 5, 9: 6, 10: 7, 11: 8 };
function b58encBlock(bytes) {
  let v = 0n;
  for (const b of bytes) v = v * 256n + BigInt(b);
  let s = '';
  for (let i = 0; i < ENC_LEN[bytes.length]; i++) {
    s = AL[Number(v % 58n)] + s;
    v /= 58n;
  }
  return s;
}
function b58enc(bytes) {
  let s = '';
  for (let o = 0; o < bytes.length; o += 8) s += b58encBlock(bytes.slice(o, o + 8));
  return s;
}
function b58blockVal(str) {
  let v = 0n;
  for (const ch of str) v = v * 58n + BigInt(AL.indexOf(ch));
  return v;
}
function b58dec(str) {
  const out = [];
  for (let o = 0; o < str.length; o += 11) {
    const blk = str.slice(o, o + 11);
    const size = DEC_LEN[blk.length];
    let v = b58blockVal(blk);
    const bytes = [];
    for (let i = 0; i < size; i++) {
      bytes.unshift(Number(v & 0xffn));
      v >>= 8n;
    }
    out.push(...bytes);
  }
  return Uint8Array.from(out);
}
/** A 95-character address from parts; `sumFlip` flips one bit of checksum byte k. */
function mkAddr(net, spend, view, sumFlip = -1) {
  const body = cat([net], spend, view);
  const sum = keccakO(body).slice(0, 4);
  if (sumFlip >= 0) sum[sumFlip] ^= 0x01;
  return b58enc(cat(body, sum));
}

/* ── known literals (§2) ───────────────────────────────────────────────── */

const SEED = [
  ['supportxmr', 'SupportXMR', 'supportxmr.com', '467Z6kX12fcVDh3SxW32jF9f144Mh5pKE8ccedhTFSSXDHxWR7HxBnxaVzMbPwwv5fNF5LzWNmoSRVVdij4qukNFPyWbxbR', false],
  ['hashvault', 'HashVault', 'hashvault.pro', '43MadZ2x3FNiaCAMMrWkHLcSjC5v2QGcs5oZJDqXwyA6VQ454AASYihRbAtznDXS9C1eDhvmAu6u6WCdjxXKY4QUL8H5tYD', false],
  ['moneroocean', 'MoneroOcean', 'moneroocean.stream', '48VGGDaFWeedcSGkJ1Ww3eUnMxzGCgoMwV6ZS5enen9u1PjoWduKxszcy81zLCvoDEUmeBoGXu2adEqWV1Z6aGGHECnymR6', false],
  ['xmrpoolEu', 'xmrpool.eu', 'xmrpool.eu', '42j5RuCKprvdFuttzfoowP39GnVud3rAY8K5n1F4rzpwNugfuMqbi6VgFMmpCgsuX7EZ3NVKDPPXwWidiqNJDVs6J7TuA3g', false],
  ['ownblock', 'OwnBlock', 'ownblock.xyz', '42n8gMGBrgc5UzcDTvtXBtYFfxkUfBGzKN5cMLCPzNJPgLdtbXhDBr3NJCxK9NMHF3BwHfJERS6NsStdyPypxMms2SCPGqo', true],
];
const IDS = SEED.map((s) => s[0]);

const KECCAK_EMPTY = 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470';
const KECCAK_ABC = '4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45';
const SHA3_EMPTY = 'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a';
const G_HEX = '5866666666666666666666666666666666666666666666666666666666666666';

/* the real blocks of §2: [extra hex, output key, view tag, tags, nonce, mm] */
const BLK = {
  3832930: {
    pool: 'supportxmr',
    extra: '032100d4c00c3b9dd9f17507618420517777b980cd257a2420a06709e826b76d081e31012e64024d3246663dc7476728d2c2d7c16e6e0bbfb3bc57a962bfe670e46527e2023c00000ea71ab723bb00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
    key: '2bcd3e5a1b1ba4d04c73c906842bc3f0606761e9d2c39f086f481c9ad6f74a8a',
    tag: '7c',
    tags: '3.1.2',
    nonce: 60,
    mm: 1,
  },
  3832932: {
    pool: 'hashvault',
    extra: '032100dd6c96f61a20c2c688a248794c7ab02d7788775338336ae876d41cc8445d7f6f01aac605bca0bfa0d70f0ca76772dcff5a493105a896899dc2a8d1a0e65060fe3202110000008a27e84100000000000000000000',
    key: '2b71bf4f812b569c17f55780a7f7720a52cbb567f0282d5d9d3b027b962e18e4',
    tag: 'a6',
    tags: '3.1.2',
    nonce: 17,
    mm: 1,
  },
  3832907: {
    pool: 'moneroocean',
    extra: '03210077a62e4843715b22e32cba1e5af9751ba4b805fa5885cfae8f4c1223287ed2c0011afe310de0db0c5ed3e1d2d42f211bc09760c366f9b7b01fe4f953450668e3ce02110000091bbdfacd00000000000000000000',
    key: '37fe50c1c0a8bf5e633a0c65168669454be56080f81afe77bff827319b542a06',
    tag: '1d',
    tags: '3.1.2',
    nonce: 17,
    mm: 1,
  },
  3832971: {
    pool: 'xmrpoolEu',
    extra: '01c5e4174bfc2900ad00adda40164b57091c7b594dcd225c6891bc0778a40f71a80212b32384914f52545435700000000000000000',
    key: '4faf09ddc09774f6565ce581061dd9f3179040c2ba345b627d89cbd97095c51d',
    tag: 'd6',
    tags: '1.2',
    nonce: 18,
    mm: 0,
  },
};
const B929 = {
  extra: '01bdc812bb579dbb191bae3de08d18241212d0f17cdbe0ddf559357f1eb626aee2020832820d6663020000',
  key: '0f39f73a2e38b552114aaa37e5fb670aed4345f479e0b4d5d0f5e115a2d5a710',
  tag: '0a',
};
const B926 = {
  extra: '0177e706df4be42245d47601186a972c632e2d93b694aa0f7aa0497b8b782089250204e39c733c0321084245161fa2751a7477abdad38ec029b1fb155d482cbcbf2bb5f349c6e61b6227',
  key: 'f2a61482de027614cc0fc1fa069e0f5d371d740dab9a536afe749b6d02fe5afb',
  tag: '2b',
};
const D930 = '16078b09b0903787769a402a99de79e81cb31f7857e19e0d5f478461a6ac5c88';
const R930 = '2e64024d3246663dc7476728d2c2d7c16e6e0bbfb3bc57a962bfe670e46527e2';
const TS = 1766300000; /* a block timestamp: only the windowed cases read it */

/* ── the registry's keys, read by require, never typed and never printed ── */

const regVK = (i) => REG[i].wallets[0].viewKey;
const regVKbytes = (i) => h2b(regVK(i));
const regAddr = (i) => V.decodeAddress(REG[i].wallets[0].address);

const SECRET_LABELS = new Map(); /* 64-hex -> label, for redaction and for the leak scan */
const addSecret = (hex, label) => {
  SECRET_LABELS.set(hex, label);
  SECRET_LABELS.set(b2h(h2b(hex).reverse()), label + '(reversed)');
};
REG.forEach((e, i) => addSecret(regVK(i), `registry:${e.id}`));

function redact(s) {
  let out = String(s);
  for (const [hex, label] of SECRET_LABELS) out = out.split(hex).join(`<viewkey ${label}>`);
  return out;
}
const show = (x) => {
  try {
    const s = JSON.stringify(x, (k, v) => (typeof v === 'bigint' ? `${v}n` : v instanceof Uint8Array ? `u8:${b2h(v)}` : v));
    return redact(s === undefined ? String(x) : s.length > 260 ? s.slice(0, 260) + '…' : s);
  } catch (_) {
    return String(x);
  }
};

/** One R.ok per named case; sub-checks collect into the detail. */
async function runCase(label, fn) {
  const fails = [];
  const c = {
    t(cond, msg) {
      if (!cond) fails.push(redact(msg));
      return Boolean(cond);
    },
    eq(a, b, msg) {
      const good = isDeepStrictEqual(a, b);
      if (!good) fails.push(`${redact(msg)} — got ${show(a)}, want ${show(b)}`);
      return good;
    },
  };
  try {
    await fn(c);
  } catch (e) {
    fails.push(`threw: ${redact(String(e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e))}`);
  }
  const MAXSHOW = 12; /* a broken subject can fail thousands of sub-checks; a pipe truncates a long report */
  const shown = fails.length > MAXSHOW ? [...fails.slice(0, MAXSHOW), `… and ${fails.length - MAXSHOW} more failing checks`] : fails;
  R.ok(fails.length === 0, label, shown.join('\n     '));
}

/* ── proof helpers ─────────────────────────────────────────────────────── */

const PROOFS = []; /* every proveCoinbase result of V5..V12, for V13's leak scan */
const THREW = { threw: true };
function prove(tx, ts, reg, record = true) {
  let r;
  try {
    r = V.proveCoinbase(tx, ts, reg);
  } catch (e) {
    return THREW;
  }
  if (record) PROOFS.push(r);
  return r;
}
const none = (base) => ({ pool: null, evidence: null, wallet: null, outputIndex: null, viewTag: null, ...base });
const base = (tags, nonce, mm, outputs) => ({ tags, nonce, mm, outputs });

const vout = (outs) =>
  outs.map((o) => ({ amount: 0, target: o.tag === undefined || o.tag === null ? { key: o.key } : { tagged_key: { key: o.key, view_tag: o.tag } } }));
const realTx = (b, key = b.key, tag = b.tag) => ({ vout: vout([{ key, tag }]), extra: Array.from(h2b(b.extra)) });

/* extra-field parts */
const x1 = (Rb) => [1, ...Rb];
const x2 = (len) => [2, len, ...rbytes(len)];
const x3 = (len) => [3, len, ...rbytes(len)];
const x4 = (cnt) => [4, cnt, ...rbytes(32 * cnt)];
const rkey = () => b2h(rbytes(32));
const rtag = () => b2h(rbytes(1));

/* ── test wallets, built AFTER V2 has proven scalarMultBase ───────────── */

function makeWallet(id) {
  const a = leBig(rbytes(32)) % LQ;
  const b = leBig(rbytes(32)) % LQ;
  const A = V.encodePoint(V.scalarMultBase(a));
  const B = V.encodePoint(V.scalarMultBase(b));
  const w = {
    id,
    a,
    b,
    spend: B,
    view: A,
    address: b58enc(cat(cat([18], B, A), keccakO(cat([18], B, A)).slice(0, 4))),
    viewKey: b2h(bigLE32(a)),
    entry(o = {}) {
      return {
        id,
        name: id,
        site: `${id}.example`,
        coinbasePayouts: false,
        enabled: true,
        source: null,
        checked: null,
        wallets: [{ address: w.address, viewKey: w.viewKey }],
        ...o,
      };
    },
  };
  addSecret(w.viewKey, `test:${id}`);
  return w;
}

/** One coinbase paying wallet `w` at output `at` of `n`, tx secret r. */
function coinbase(w, { r = rbytes(32), n = 1, at = 0, tagged = true, wrongTag = false, payTo = w, tail = null, head = null } = {}) {
  const fo = V.forwardOutput({ spend: payTo.spend, view: payTo.view }, r, at);
  const txPub = V.encodePoint(V.scalarMultBase(leBig(r) % LQ)); /* R = r·G whoever is paid */
  const outs = [];
  for (let i = 0; i < n; i++) {
    if (i === at) {
      let tag = b2h([fo.viewTag]);
      if (wrongTag) tag = b2h([fo.viewTag ^ (1 + rint(255))]);
      outs.push({ key: b2h(fo.key), tag: tagged ? tag : null });
    } else outs.push({ key: rkey(), tag: tagged ? rtag() : null });
  }
  const extra = head || cat(x1(txPub), x2(8));
  return { tx: { vout: vout(outs), extra: Array.from(tail ? cat(extra, tail) : extra) }, r, txPub, fo, outs };
}

/* ======================================================================== */

R.group('view-key prover (api/_viewkey.js) and registry (api/_pool-keys.js)');

/* ── V0 · the registry's literal data ─────────────────────────────────── */
await runCase('V0 registry data · five ids, names, sites, FULL addresses, flags, version, deeply frozen', async (c) => {
  c.eq(PK.POOL_KEYS_VERSION, 1, 'POOL_KEYS_VERSION');
  c.t(Array.isArray(REG) && REG.length === 5, `five entries (${REG && REG.length})`);
  c.eq(Object.keys(PK).sort(), ['POOL_KEYS', 'POOL_KEYS_VERSION'], 'module exports exactly POOL_KEYS and POOL_KEYS_VERSION');
  SEED.forEach(([id, name, site, address, payouts], i) => {
    const e = REG[i];
    if (!e) return c.t(false, `entry ${i} missing`);
    c.eq(
      [e.id, e.name, e.site, e.coinbasePayouts, e.enabled, e.source, e.checked],
      [id, name, site, payouts, true, null, null],
      `entry ${i} (${id}): id, name, site, coinbasePayouts, enabled, source, checked`,
    );
    c.eq(Object.keys(e), ['id', 'name', 'site', 'coinbasePayouts', 'enabled', 'source', 'checked', 'wallets'], `${id}: exactly these keys, in this order`);
    c.t(Array.isArray(e.wallets) && e.wallets.length === 1, `${id}: one wallet`);
    const w = e.wallets && e.wallets[0];
    c.eq(w && w.address, address, `${id}: the full first-wallet address`);
    c.eq(w && Object.keys(w), ['address', 'viewKey'], `${id}: wallet carries no window (from/until)`);
    c.t(w && typeof w.viewKey === 'string' && /^[0-9a-f]{64}$/.test(w.viewKey), `${id}: viewKey is 64 lower-case hex`);
  });
  c.eq(REG.map((e) => e.id), IDS, 'ids in registry order');
  /* deeply frozen: every container, and a write is refused (this file is strict-mode) */
  const walk = (o, path) => {
    if (o === null || typeof o !== 'object') return;
    c.t(Object.isFrozen(o), `${path} is frozen`);
    for (const k of Object.keys(o)) walk(o[k], `${path}.${k}`);
  };
  walk(REG, 'POOL_KEYS');
  const attempts = [
    () => { REG[0].id = 'x'; },
    () => { REG[0].enabled = false; },
    () => { REG[0].wallets[0].viewKey = '00'; },
    () => { REG[0].wallets.push({}); },
    () => { REG.push({}); },
    () => { REG[0].wallets[0].from = 1; },
  ];
  attempts.forEach((f, i) => {
    let threw = false;
    try { f(); } catch (e) { threw = e instanceof TypeError; }
    c.t(threw, `write attempt ${i} is refused with a TypeError`);
  });
  c.eq(REG[0].id, 'supportxmr', 'and the registry is unchanged after the attempts');
});

/* ── V1 · Keccak-256 ──────────────────────────────────────────────────── */
await runCase('V1 Keccak-256 · §2 vectors, not SHA3-256, lengths 135/136/137 against an independent sponge', async (c) => {
  const k = (b) => V.keccak256(b);
  c.eq(b2h(k(new Uint8Array(0))), KECCAK_EMPTY, 'Keccak-256("")');
  c.eq(b2h(k(Uint8Array.from([97, 98, 99]))), KECCAK_ABC, 'Keccak-256("abc")');
  c.t(b2h(k(new Uint8Array(0))) !== SHA3_EMPTY, '"" is NOT the SHA3-256 value');
  c.eq(b2h(k([97, 98, 99])), KECCAK_ABC, 'a plain array of bytes is accepted');
  c.eq(k('abc'), null, 'a string is refused with null');
  c.eq(k([1, 256]), null, 'a non-byte value is refused with null');
  c.eq(k(null), null, 'null is refused with null');

  /* the oracle itself, anchored twice, so it is not a copy of the subject */
  c.eq(b2h(keccakO(new Uint8Array(0))), KECCAK_EMPTY, 'oracle: Keccak-256("") matches §2');
  c.eq(b2h(keccakO(Uint8Array.from([97, 98, 99]))), KECCAK_ABC, 'oracle: Keccak-256("abc") matches §2');
  const lens = [0, 1, 2, 31, 55, 56, 64, 100, 134, 135, 136, 137, 138, 200, 270, 271, 272, 273, 400];
  const inputs = lens.map((n) => rbytes(n));
  for (const m of inputs) {
    c.eq(b2h(keccakO(m, 0x06)), crypto.createHash('sha3-256').update(m).digest('hex'), `oracle with pad 0x06 equals Node sha3-256 at length ${m.length}`);
  }
  for (const m of inputs) c.eq(b2h(k(m)), b2h(keccakO(m)), `module equals the independent Keccak at length ${m.length}`);
  /* the single padding byte 0x81 (length 135) is where the two pad bytes share a byte */
  c.eq(b2h(k(new Uint8Array(135).fill(0xff))), b2h(keccakO(new Uint8Array(135).fill(0xff))), 'length 135, all 0xff');
  c.eq(b2h(k(new Uint8Array(136).fill(0))), b2h(keccakO(new Uint8Array(136).fill(0))), 'length 136, all zero');
  c.eq(b2h(k(new Uint8Array(137).fill(0x80))), b2h(keccakO(new Uint8Array(137).fill(0x80))), 'length 137, all 0x80');
  /* the state is not carried between calls */
  const first = b2h(k(inputs[10]));
  k(inputs[5]);
  c.eq(b2h(k(inputs[10])), first, 'a second call on the same input answers the same');
});

/* ── V2 · G and the Ed25519 group ─────────────────────────────────────── */
await runCase('V2 Ed25519 · G encodes as §2, 20 seeded key pairs against Node crypto, scalarMult agrees', async (c) => {
  c.eq(b2h(V.encodePoint(V.scalarMultBase(1n))), G_HEX, 'G encodes as 5866...66');
  c.eq(b2h(eenc(GO)), G_HEX, 'oracle: G encodes as 5866...66');
  c.eq(b2h(V.encodePoint(V.scalarMultBase(0n))), '01' + '00'.repeat(31), '0·G is the identity (y = 1)');
  c.eq(b2h(V.encodePoint(V.scalarMultBase(V.L))), '01' + '00'.repeat(31), 'l·G is the identity');
  c.eq(b2h(V.encodePoint(V.scalarMultBase(V.L + 7n))), b2h(V.encodePoint(V.scalarMultBase(7n))), '(l+7)·G = 7·G');
  c.eq(V.scalarMultBase(-1n), null, 'a negative scalar is refused');
  c.eq(V.scalarMultBase(5), null, 'a Number is refused');
  c.eq(V.scalarMultBase('5'), null, 'a string is refused');
  c.eq(V.P, (1n << 255n) - 19n, 'exported P');
  c.eq(V.L, LQ, 'exported L');
  const PKCS8 = Buffer.from('302e020100300506032b657004220420', 'hex');
  for (let n = 0; n < 20; n++) {
    const seed = rbytes(32);
    const sk = crypto.createPrivateKey({ key: Buffer.concat([PKCS8, Buffer.from(seed)]), format: 'der', type: 'pkcs8' });
    const jwk = sk.export({ format: 'jwk' });
    const nodePub = Buffer.from(jwk.x, 'base64url').toString('hex');
    const hh = crypto.createHash('sha512').update(seed).digest().subarray(0, 32);
    const s = Uint8Array.from(hh);
    s[0] &= 248;
    s[31] &= 127;
    s[31] |= 64;
    const scalar = leBig(s);
    c.eq(b2h(V.encodePoint(V.scalarMultBase(scalar))), nodePub, `seed ${n}: clamp(sha512(seed))·G equals Node's Ed25519 public key`);
    if (n < 3) c.eq(b2h(eenc(emul(scalar, GO))), nodePub, `seed ${n}: the affine oracle agrees with Node too`);
  }
  /* the variable-base multiply agrees with the fixed-base one, and with the oracle */
  const Gpt = V.decodePoint(h2b(G_HEX));
  c.t(Gpt !== null, 'decodePoint(G) is a point');
  c.eq(b2h(V.encodePoint(Gpt)), G_HEX, 'decode → encode round-trips G');
  for (let n = 0; n < 8; n++) {
    const k = leBig(rbytes(32)) % LQ;
    const viaVar = b2h(V.encodePoint(V.scalarMult(k, Gpt)));
    c.eq(viaVar, b2h(V.encodePoint(V.scalarMultBase(k))), `scalarMult(k, G) equals scalarMultBase(k), case ${n}`);
    if (n < 2) c.eq(viaVar, b2h(eenc(emul(k, GO))), `scalarMult(k, G) equals the affine oracle, case ${n}`);
  }
  c.eq(b2h(V.encodePoint(V.scalarMult(0n, Gpt))), '01' + '00'.repeat(31), 'scalarMult(0, G) is the identity');
  c.eq(V.scalarMult(5n, null), null, 'scalarMult on a non-point is refused');
  c.eq(V.scalarMult(-5n, Gpt), null, 'scalarMult with a negative scalar is refused');
});

/* test wallets exist only now, after V2 has proven scalarMultBase */
const W = makeWallet('testpoola');
const W2 = makeWallet('testpoolb');
const WX = makeWallet('stranger');

/* ── V3 · address ─────────────────────────────────────────────────────── */
await runCase('V3 address · five decode (net 18, 32+32), checksum, net 42/19, length, alphabet, non-string', async (c) => {
  for (let i = 0; i < 5; i++) {
    const a = REG[i].wallets[0].address;
    const d = V.decodeAddress(a);
    c.t(d !== null, `${IDS[i]}: decodes`);
    if (d === null) continue;
    const raw = b58dec(a);
    c.eq(d.net, 18, `${IDS[i]}: network 18`);
    c.eq([d.spend.length, d.view.length], [32, 32], `${IDS[i]}: 32+32 bytes`);
    c.eq([b2h(d.spend), b2h(d.view)], [b2h(raw.slice(1, 33)), b2h(raw.slice(33, 65))], `${IDS[i]}: spend and view equal the independent decode`);
    c.eq(b58enc(raw), a, `${IDS[i]}: the independent encoder reproduces the literal address`);
    c.eq(b2h(raw.slice(65)), b2h(keccakO(raw.slice(0, 65)).slice(0, 4)), `${IDS[i]}: checksum is Keccak-256 of the first 65 bytes`);
  }
  const base0 = regAddr(0);
  const sp = base0.spend;
  const vw = base0.view;
  /* control: my own encoder, net 18 and a correct checksum, IS accepted */
  c.t(V.decodeAddress(mkAddr(18, sp, vw)) !== null, 'control: net 18 with a correct checksum, built here, decodes');
  /* network bytes with a CORRECT checksum */
  for (const net of [42, 19, 0, 17, 20, 24, 53, 255]) {
    c.eq(V.decodeAddress(mkAddr(net, sp, vw)), null, `network byte ${net} with a correct checksum is refused`);
  }
  /* each checksum byte, flipped by one bit (the encoder computes everything else right) */
  for (let k = 0; k < 4; k++) c.eq(V.decodeAddress(mkAddr(18, sp, vw, k)), null, `checksum byte ${k} flipped is refused`);
  /* a wrong payload under the old checksum */
  const raw = b58dec(REG[0].wallets[0].address);
  const bad = Uint8Array.from(raw);
  bad[10] ^= 1;
  c.eq(V.decodeAddress(b58enc(bad)), null, 'a flipped spend-key bit under the original checksum is refused');
  const bad2 = Uint8Array.from(raw);
  bad2[40] ^= 1;
  c.eq(V.decodeAddress(b58enc(bad2)), null, 'a flipped view-key bit under the original checksum is refused');
  /* a flipped CHARACTER (the last one, then a middle one) */
  const a0 = REG[0].wallets[0].address;
  const swap = (s, i) => s.slice(0, i) + (s[i] === 'q' ? 'r' : 'q') + s.slice(i + 1);
  c.eq(V.decodeAddress(swap(a0, 94)), null, 'a flipped last character is refused');
  c.eq(V.decodeAddress(swap(a0, 47)), null, 'a flipped middle character is refused');
  /* length */
  c.eq(V.decodeAddress(a0.slice(0, 94)), null, '94 characters is refused');
  c.eq(V.decodeAddress(a0 + '1'), null, '96 characters is refused');
  c.eq(V.decodeAddress(''), null, 'the empty string is refused');
  /* characters outside the alphabet */
  for (const ch of ['0', 'O', 'I', 'l', '+', ' ', 'é', '\u0000']) {
    c.eq(V.decodeAddress(a0.slice(0, 20) + ch + a0.slice(21)), null, `character ${JSON.stringify(ch)} is refused`);
  }
  /* an out-of-alphabet character that, if read as digit -1, would decode to the SAME bytes:
     take a block whose digit at position p is 'z' (57) preceded by e < 57, raise the
     preceding digit by one and write '0' for the 'z': (e+1)·58 - 1 = e·58 + 57 */
  let crafted = null;
  let craftedFrom = null;
  for (let ai = 0; ai < 5 && crafted === null; ai++) {
    const a = REG[ai].wallets[0].address;
    for (let p = 1; p < 88; p++) {
      if (p % 11 === 0) continue;
      const prev = AL.indexOf(a[p - 1]);
      if (a[p] === 'z' && prev >= 0 && prev < 57) {
        crafted = a.slice(0, p - 1) + AL[prev + 1] + '0' + a.slice(p + 1);
        craftedFrom = a;
        break;
      }
    }
  }
  c.t(crafted !== null, 'fixture: an address with a mid-block "z" to build the digit -1 probe from');
  if (crafted !== null) {
    const digitVal = (str) => [...str].reduce((v, ch) => v * 58n + BigInt(ch === '0' ? -1 : AL.indexOf(ch)), 0n);
    const blk = Math.floor(crafted.indexOf('0') / 11) * 11;
    const blkLen = Math.min(11, 95 - blk);
    c.t(crafted !== craftedFrom && digitVal(crafted.slice(blk, blk + blkLen)) === b58blockVal(craftedFrom.slice(blk, blk + blkLen)), 'fixture: reading "0" as digit -1 gives the same block value as the valid address');
    c.eq(V.decodeAddress(crafted), null, 'an out-of-alphabet "0" is refused even where reading it as digit -1 would reproduce a valid address');
  }
  /* a final 7-character block that encodes a value too large for its 5 bytes, wrapping to the valid bytes */
  const last = a0.slice(88);
  const lastVal = b58blockVal(last);
  const overflowVal = lastVal + (1n << 40n);
  c.t(overflowVal < 58n ** 7n, 'fixture: the overflow value still fits seven characters');
  let ov = '';
  let t = overflowVal;
  for (let i = 0; i < 7; i++) {
    ov = AL[Number(t % 58n)] + ov;
    t /= 58n;
  }
  c.eq(V.decodeAddress(a0.slice(0, 88) + ov), null, 'a last block whose value exceeds 2^40 is refused, though its low 40 bits equal a valid address');
  /* non-strings never throw and never decode */
  for (const bad3 of [null, undefined, 95, {}, [], [a0], true, h2b('00'), { length: 95 }, new String(a0)]) {
    let r;
    try { r = V.decodeAddress(bad3); } catch (e) { r = 'THREW'; }
    c.eq(r, null, `non-string ${show(bad3)} is refused with null`);
  }
});

/* ── V4 · registry gate a·G == A ──────────────────────────────────────── */
await runCase('V4 registry gate · five valid (a·G == A against the oracle), one flipped key byte drops exactly that entry', async (c) => {
  const gate = V.checkRegistry(REG);
  c.eq(gate.valid.map((e) => e.id), IDS, 'all five valid, in order');
  c.eq(gate.dropped, [], 'none dropped');
  /* the gate's own premise, checked by the oracle: a·G == A for every entry */
  for (let i = 0; i < 5; i++) {
    const a = leBig(regVKbytes(i)) % LQ;
    const A = b58dec(REG[i].wallets[0].address).slice(33, 65);
    c.eq(b2h(eenc(emul(a, GO))), b2h(A), `${IDS[i]}: a·G == A by the affine oracle`);
  }
  for (let i = 0; i < 5; i++) {
    for (const byteIdx of [0, 17, 31]) {
      const reg = clone(REG);
      const kb = h2b(reg[i].wallets[0].viewKey);
      kb[byteIdx] ^= 0x04;
      reg[i].wallets[0].viewKey = b2h(kb);
      const g = V.checkRegistry(reg);
      c.eq(g.valid.map((e) => e.id), IDS.filter((_, j) => j !== i), `${IDS[i]} with key byte ${byteIdx} flipped: dropped, the other four stay`);
      c.eq(g.dropped, [{ id: IDS[i], reason: 'mismatch' }], `${IDS[i]} byte ${byteIdx}: reported as dropped with reason "mismatch"`);
    }
  }
  /* an address from another entry under this entry's key is a mismatch too */
  const swapped = clone(REG);
  swapped[1].wallets[0].address = REG[2].wallets[0].address;
  c.eq(V.checkRegistry(swapped).dropped, [{ id: 'hashvault', reason: 'mismatch' }], 'another pool\'s address under this key: mismatch');
  /* the gate's structure rules, each with its exact reason */
  const one = (mut) => {
    const reg = clone(REG.slice(0, 2));
    mut(reg);
    return V.checkRegistry(reg);
  };
  c.eq(one((r) => { r[1].id = r[0].id; }).dropped, [{ id: 'supportxmr', reason: 'duplicate id' }], 'a duplicate id: the second is dropped');
  c.eq(one((r) => { r[1].id = 'p2pool'; }).dropped, [{ id: 'p2pool', reason: 'reserved id' }], 'the id "p2pool" is reserved');
  for (const bad of ['', 'Bad', '1abc', 'has space', 'a'.repeat(33), 'x-y']) {
    c.eq(one((r) => { r[1].id = bad; }).dropped, [{ id: bad, reason: 'bad id' }], `id ${JSON.stringify(bad)} is refused`);
  }
  c.eq(one((r) => { r[1].id = 5; }).dropped, [{ id: null, reason: 'bad id' }], 'a non-string id is refused and reported with id null');
  c.eq(one((r) => { r[1].wallets = []; }).dropped, [{ id: 'hashvault', reason: 'no wallets' }], 'no wallets is refused');
  c.eq(one((r) => { delete r[1].wallets; }).dropped, [{ id: 'hashvault', reason: 'no wallets' }], 'a missing wallets field is refused');
  c.eq(one((r) => { r[1].from = 5; }).dropped, [{ id: 'hashvault', reason: 'from/until on the entry, not a wallet' }], 'from on the entry is refused');
  c.eq(one((r) => { r[1].until = 5; }).dropped, [{ id: 'hashvault', reason: 'from/until on the entry, not a wallet' }], 'until on the entry is refused');
  c.eq(one((r) => { r[1].wallets[0].address = r[1].wallets[0].address.slice(1); }).dropped, [{ id: 'hashvault', reason: 'bad address' }], 'a bad address is refused');
  c.eq(one((r) => { r[1].wallets[0].viewKey = r[1].wallets[0].viewKey.toUpperCase(); }).dropped, [{ id: 'hashvault', reason: 'bad view key' }], 'upper-case hex is refused');
  c.eq(one((r) => { r[1].wallets[0].viewKey = r[1].wallets[0].viewKey.slice(2); }).dropped, [{ id: 'hashvault', reason: 'bad view key' }], 'a short view key is refused');
  c.eq(one((r) => { r[1].wallets[0].viewKey = '00'.repeat(32); }).dropped, [{ id: 'hashvault', reason: 'bad view key' }], 'the zero view key is refused');
  c.eq(one((r) => { r[1].wallets[0].viewKey = b2h(bigLE32(LQ)); }).dropped, [{ id: 'hashvault', reason: 'bad view key' }], 'a view key equal to l (zero mod l) is refused');
  c.eq(one((r) => { r[1].wallets[0] = null; }).dropped, [{ id: 'hashvault', reason: 'wallet not an object' }], 'a null wallet is refused');
  c.eq(V.checkRegistry([null, 5, 'x', [], undefined]).dropped, [null, 5, 'x', [], undefined].map(() => ({ id: null, reason: 'not an object' })), 'junk entries are dropped as "not an object"');
  for (const nonArr of [null, undefined, 'str', 5, {}]) c.eq(V.checkRegistry(nonArr), { valid: [], dropped: [] }, `a non-array registry ${show(nonArr)} gives nothing`);
  /* a disabled entry is still gate-checked */
  const dis = clone(REG);
  dis[0].enabled = false;
  c.eq(V.checkRegistry(dis).valid.length, 5, 'a disabled entry with a good key is accepted');
  dis[0].wallets[0].viewKey = b2h(h2b(dis[0].wallets[0].viewKey).map((x, i) => (i === 3 ? x ^ 1 : x)));
  c.eq(V.checkRegistry(dis).dropped, [{ id: 'supportxmr', reason: 'mismatch' }], 'a disabled entry with a flipped key is still dropped');
  /* a getter that throws inside an entry does not throw out of the gate */
  const boom = { id: 'boom', get wallets() { throw new Error('x'); } };
  let out;
  try { out = V.checkRegistry([boom, clone(REG[0])]); } catch (e) { out = 'THREW'; }
  c.eq(out === 'THREW' ? out : [out.valid.map((e) => e.id), out.dropped], [['supportxmr'], [{ id: 'boom', reason: 'unreadable' }]], 'a throwing getter drops that entry only and never throws');
});

/* ── V5 · the real blocks ─────────────────────────────────────────────── */
await runCase('V5 real blocks · 3,832,930 / 932 / 907 / 971 prove to their own pool and to no other', async (c) => {
  for (const [height, b] of Object.entries(BLK)) {
    const i = IDS.indexOf(b.pool);
    const tx = realTx(b);
    const got = prove(tx, TS, REG);
    c.eq(
      got,
      { pool: b.pool, evidence: 'viewkey', wallet: 0, outputIndex: 0, viewTag: b.tag, tags: b.tags, nonce: b.nonce, mm: b.mm, outputs: 1 },
      `block ${height}: proves to ${b.pool}, viewkey, wallet 0, output 0, exact tags/nonce/mm/outputs`,
    );
    const without = prove(tx, TS, REG.filter((e) => e.id !== b.pool));
    c.eq(without, none(base(b.tags, b.nonce, b.mm, 1)), `block ${height}: with ${b.pool} removed from the registry the pool is null (no other entry proves it)`);
    for (let j = 0; j < 5; j++) {
      if (j === i) continue;
      c.eq(prove(tx, TS, [REG[j]]).pool, null, `block ${height}: ${IDS[j]} alone does not prove it`);
    }
  }
  /* block 930's intermediate values, from §2 */
  const D = V.derivation(h2b(R930), regVKbytes(0));
  c.eq(b2h(D), D930, 'block 930: D = 8·(a·R) equals §2');
  c.eq(V.viewTagOf(D, 0), 0x7c, 'block 930: the view tag of output 0 is 7c');
  c.eq(b2h(V.derivedKey(D, 0, regAddr(0).spend)), BLK[3832930].key, 'block 930: P\' = Hs(D‖0)·G + B equals the output key');
  /* and D by the independent oracle: 8·(a·R) with the affine group law */
  const Rpt = edec(h2b(R930));
  c.t(Rpt !== null, 'oracle decodes R of block 930');
  c.eq(b2h(eenc(mul8(emul(leBig(regVKbytes(0)) % LQ, Rpt)))), D930, 'block 930: D equals the affine oracle');
  /* the parsed extra of block 930 */
  const pe = V.parseExtra(h2b(BLK[3832930].extra));
  c.eq([pe.tags.join('.'), pe.nonce, pe.mm, b2h(pe.txPub)], ['3.1.2', 60, 1, R930], 'block 930: parseExtra tags 3.1.2, nonce 60, one merge-mining tag, R as §2');
  /* a block proves under the full registry, whichever order it is in */
  const rev = REG.slice().reverse();
  for (const b of Object.values(BLK)) c.eq(prove(realTx(b), TS, rev).pool, b.pool, `${b.pool}: the order of the registry does not matter`);
  /* the timestamp is not needed by an unbounded wallet */
  c.eq(prove(realTx(BLK[3832930]), undefined, REG).pool, 'supportxmr', 'no timestamp: an unbounded wallet still proves');
  /* a different output key (one nibble) is not the pool's */
  const k = BLK[3832930].key;
  c.eq(prove(realTx(BLK[3832930], (k[0] === '0' ? '1' : '0') + k.slice(1)), TS, REG).pool, null, 'one nibble of the output key changed: no proof');
});

/* ── V6 · the negative block ──────────────────────────────────────────── */
await runCase('V6 block 3,832,929 proves to nobody (pool null, evidence null, tags 1.2, nonce 8, mm 0)', async (c) => {
  const tx = { vout: vout([{ key: B929.key, tag: B929.tag }]), extra: Array.from(h2b(B929.extra)) };
  c.eq(prove(tx, TS, REG), none(base('1.2', 8, 0, 1)), 'block 929 against the full registry');
  const pe = V.parseExtra(h2b(B929.extra));
  c.eq([pe.tags.join('.'), pe.nonce, pe.mm], ['1.2', 8, 0], 'parseExtra of 929');
  for (let j = 0; j < 5; j++) c.eq(prove(tx, TS, [REG[j]]).pool, null, `${IDS[j]} alone does not prove 929`);
  /* untagged form of the same output: the full derivation also finds nothing */
  const tx2 = { vout: vout([{ key: B929.key }]), extra: tx.extra };
  c.eq(prove(tx2, TS, REG), none(base('1.2', 8, 0, 1)), 'the same output without its view tag: still nobody');
});

/* ── V7 · the P2Pool-shaped block ─────────────────────────────────────── */
await runCase('V7 block 3,832,926 is p2pool / shape, 39 outputs, tags 1.2.3, nonce 4, mm 1', async (c) => {
  const outs = [{ key: B926.key, tag: B926.tag }];
  const seen = new Set([B926.key]);
  while (outs.length < 39) {
    const key = b2h(V.encodePoint(V.scalarMultBase(leBig(rbytes(32)) % LQ)));
    if (seen.has(key)) continue;
    seen.add(key);
    outs.push({ key, tag: rtag() });
  }
  const tx = { vout: vout(outs), extra: Array.from(h2b(B926.extra)) };
  c.eq(prove(tx, TS, REG), { pool: 'p2pool', evidence: 'shape', wallet: null, outputIndex: null, viewTag: null, tags: '1.2.3', nonce: 4, mm: 1, outputs: 39 }, 'block 926: p2pool, shape, wallet/outputIndex/viewTag null, tags 1.2.3, nonce 4, mm 1, 39 outputs');
  c.eq(prove(tx, TS, []).pool, 'p2pool', 'shape needs no registry');
  c.eq(prove(tx, TS, null).pool, 'p2pool', 'shape needs no registry (null)');
  c.eq(V.isP2PoolShape(tx), true, 'isP2PoolShape: true');
  const pe = V.parseExtra(h2b(B926.extra));
  c.eq([pe.tags.join('.'), pe.nonce, pe.mm], ['1.2.3', 4, 1], 'parseExtra of 926');
  /* shape is by form alone: the same 39 outputs with the extra's tags reordered are not shape */
  const reordered = Array.from(cat(h2b(B926.extra.slice(0, 66)), h2b(B926.extra.slice(78)), h2b(B926.extra.slice(66, 78))));
  const pe2 = V.parseExtra(reordered);
  c.t(pe2 !== null && pe2.tags.join('.') !== '1.2.3', `fixture: reordered extra reads as ${pe2 && pe2.tags.join('.')}`);
  c.eq(V.isP2PoolShape({ vout: tx.vout, extra: reordered }), false, 'tags not 1.2.3 (reordered): not shape');
  c.eq(V.isP2PoolShape({ vout: tx.vout.slice(0, 1), extra: tx.extra }), false, 'a single output: not shape');
  c.eq(V.isP2PoolShape({ vout: tx.vout.slice(0, 2), extra: tx.extra }), true, 'two outputs: shape');
  for (const bad of [null, undefined, 'x', 5, {}, { vout: [] }, { vout: tx.vout }, { vout: tx.vout, extra: [9] }]) {
    let r;
    try { r = V.isP2PoolShape(bad); } catch (e) { r = 'THREW'; }
    c.eq(r, false, `isP2PoolShape(${show(bad)}) is false`);
  }
});

/* ── V8 · forward derivation, then the view-tag fast path vs the full derivation ── */
await runCase('V8 forward derivation vs real vectors, varint, then 1,000 seeded view-tag vs full-derivation cases', async (c) => {
  /* (a) the primitives forwardOutput is built from, against the REAL §2 vectors */
  for (const [height, b] of Object.entries(BLK)) {
    const i = IDS.indexOf(b.pool);
    const pe = V.parseExtra(h2b(b.extra));
    const D = V.derivation(pe.txPub, regVKbytes(i));
    c.t(D !== null, `block ${height}: D derives`);
    if (D === null) continue;
    c.eq(b2h(V.derivedKey(D, 0, regAddr(i).spend)), b.key, `block ${height}: derivedKey(D, 0, B) reproduces the on-chain output key`);
    c.eq(b2h([V.viewTagOf(D, 0)]), b.tag, `block ${height}: viewTagOf(D, 0) reproduces the on-chain view tag`);
  }
  /* (b) forwardOutput against the independent oracle, at the varint boundaries */
  const r = rbytes(32);
  const rr = leBig(r) % LQ;
  const Aoracle = edec(W.view);
  const Boracle = edec(W.spend);
  c.eq(b2h(W.view), b2h(eenc(emul(W.a, GO))), 'test wallet: A = a·G by the oracle (scalarMultBase is proven)');
  const Dor = mul8(emul(rr, Aoracle));
  const DorB = eenc(Dor);
  const RorB = eenc(emul(rr, GO));
  for (const i of [0, 1, 127, 128, 300, 16384]) {
    const fo = V.forwardOutput({ spend: W.spend, view: W.view }, r, i);
    c.t(fo !== null, `forwardOutput at ${i} answers`);
    if (fo === null) continue;
    const vi = i < 128 ? [i] : i < 16384 ? [(i & 127) | 128, i >> 7] : [(i & 127) | 128, ((i >> 7) & 127) | 128, i >> 14];
    const sc = leBig(keccakO(cat(DorB, vi))) % LQ;
    const key = eadd(emul(sc, GO), Boracle);
    c.eq(b2h(fo.txPub), b2h(RorB), `index ${i}: R = r·G equals the oracle`);
    c.eq(b2h(fo.key), b2h(eenc(key)), `index ${i}: P' = Hs(D‖varint(i))·G + B equals the oracle`);
    c.eq(fo.viewTag, keccakO(cat(Uint8Array.from([118, 105, 101, 119, 95, 116, 97, 103]), DorB, vi))[0], `index ${i}: the view tag equals the oracle`);
    /* receiver side agrees with the sender side */
    const D = V.derivation(fo.txPub, bigLE32(W.a));
    c.eq(b2h(D), b2h(DorB), `index ${i}: the receiver's D equals the sender's D (8·r·A = 8·a·R)`);
    c.eq([b2h(V.derivedKey(D, i, W.spend)), V.viewTagOf(D, i)], [b2h(fo.key), fo.viewTag], `index ${i}: derivedKey/viewTagOf agree with forwardOutput`);
  }
  c.eq([V.varint(0), V.varint(1), V.varint(127), V.varint(128), V.varint(129), V.varint(300), V.varint(16383), V.varint(16384), V.varint(2 ** 32)], [[0], [1], [127], [128, 1], [129, 1], [172, 2], [255, 127], [128, 128, 1], [128, 128, 128, 128, 16]], 'varint literals at 0, 1, 127, 128, 129, 300, 16383, 16384, 2^32');
  c.eq([V.varint(-1), V.varint(1.5), V.varint('1'), V.varint(NaN), V.varint(2 ** 60)], [null, null, null, null, null], 'varint refuses a negative, fraction, string, NaN and an unsafe integer');
  c.eq([V.derivation(h2b(G_HEX), new Uint8Array(33)), V.derivation(h2b(G_HEX), new Uint8Array(31)), V.scalarFromBytesLE(new Uint8Array(33))], [null, null, null], 'a view key that is not 32 bytes is refused');
  c.eq([V.viewTagOf(new Uint8Array(32), -1), V.viewTagOf(new Uint8Array(31), 0), V.viewTagOf(null, 0), V.derivedKey(new Uint8Array(32), 0, new Uint8Array(31)), V.derivation(new Uint8Array(31), new Uint8Array(32))], [null, null, null, null, null], 'the derivation helpers refuse bad arguments with null');
  c.eq(V.forwardOutput(null, r, 0), null, 'forwardOutput(null) is null');
  c.eq(V.forwardOutput({ spend: new Uint8Array(32).fill(2), view: W.view }, r, 0), null, 'forwardOutput with an undecodable spend key is null');

  /* (c) 1,000 seeded cases: the tag path equals the full path */
  const reg = [W.entry({ coinbasePayouts: true })];
  let nPay = 0;
  let nNon = 0;
  let nWrong = 0;
  let nIdx127 = 0;
  let nIdxBig = 0;
  let nSame = 0;
  const idxCycle = [0, 1, 0, 2, 1, 0, 5, 1, 0, 1];
  for (let k = 0; k < 1000; k++) {
    const pays = k % 2 === 0;
    const j = k >> 1;
    if (pays) {
      const wrong = j % 5 === 4;
      let at = idxCycle[j % 10];
      if (j % 60 === 3) at = 127;
      if (j % 60 === 8) at = 128;
      const n = at === 0 && j % 3 === 0 ? 1 : at + 1 + rint(2);
      const { tx } = coinbase(W, { n, at, wrongTag: wrong });
      const txU = { vout: tx.vout.map((o) => ({ amount: 0, target: { key: o.target.tagged_key.key } })), extra: tx.extra };
      const withTag = prove(tx, TS, reg);
      const noTag = prove(txU, TS, reg);
      const want = { pool: 'testpoola', evidence: 'viewkey', wallet: 0, outputIndex: at };
      c.eq(noTag && { pool: noTag.pool, evidence: noTag.evidence, wallet: noTag.wallet, outputIndex: noTag.outputIndex }, want, `case ${k}: the full derivation (target.key form) proves index ${at} of ${n}`);
      if (wrong) {
        nWrong++;
        c.eq(withTag && { pool: withTag.pool, evidence: withTag.evidence, wallet: withTag.wallet, outputIndex: withTag.outputIndex }, { pool: null, evidence: null, wallet: null, outputIndex: null }, `case ${k}: a WRONG view tag on a right key is unattributed with the tag present`);
      } else {
        nPay++;
        const eqv = withTag && noTag && isDeepStrictEqual({ ...withTag, viewTag: null }, { ...noTag, viewTag: null });
        c.t(eqv, `case ${k}: the tag-present answer equals the tag-absent answer`);
        c.eq(withTag && withTag.outputIndex, at, `case ${k}: tag-present outputIndex`);
        if (eqv) nSame++;
      }
      if (at === 127 || at === 128) nIdx127++;
      if (at >= 5) nIdxBig++;
    } else {
      nNon++;
      const mode = j % 3;
      const n = 1 + rint(3);
      const at = rint(n);
      const { tx } = mode === 0 ? coinbase(W, { n, at, payTo: WX }) : mode === 1 ? coinbase(W, { n, at, payTo: W2 }) : coinbase(W, { n, at: -1 });
      const txU = { vout: tx.vout.map((o) => ({ amount: 0, target: { key: o.target.tagged_key.key } })), extra: tx.extra };
      const a = prove(tx, TS, reg);
      const b = prove(txU, TS, reg);
      c.t(a && b && a.pool === null && b.pool === null && a.evidence === null && b.evidence === null, `case ${k}: an output paying someone else is unattributed both ways`);
    }
  }
  c.eq([nPay, nWrong, nNon], [400, 100, 500], 'case counts: 400 paying with a right tag, 100 paying with a wrong tag, 500 not paying');
  c.eq(nSame, 400, 'all 400 right-tag cases: tag-present == tag-absent');
  c.t(nIdx127 >= 14, `${nIdx127} cases at output index 127 or 128 (the varint boundary)`);
  R.info(`V8: ${nSame} tag-present == tag-absent on paying cases (of ${nPay + nWrong} paying, ${nIdx127} of them at index 127/128, ${nIdxBig} at index >= 5); ${nWrong} wrong-tag cases unattributed with the tag and proven without it; ${nNon} non-paying cases unattributed both ways`);
});

/* ── V9 · malformed input never throws and never names a pool ────────── */
await runCase('V9 malformed input · R (y>=p, off-curve, x=0 with sign), extra cuts, 0x80, tag 4, unknown tag, junk everywhere', async (c) => {
  const regW = [W.entry()];
  const good = coinbase(W, { n: 1, at: 0 });
  const goodBase = base('1.2', 8, 0, 1);
  c.eq(prove(good.tx, TS, regW), { pool: 'testpoola', evidence: 'viewkey', wallet: 0, outputIndex: 0, viewTag: good.outs[0].tag, ...goodBase }, 'control: the well-formed coinbase proves');
  const NULLISH = 'unreadable';
  const check = (label, tx, want, ...rest) => {
    const reg = rest.length > 0 ? rest[0] : regW; /* an explicit undefined must reach the prover */
    const got = prove(tx, TS, reg);
    if (want === NULLISH) c.eq(got, null, `${label}: unreadable (null), no throw`);
    else c.eq(got, want, `${label}`);
    if (got !== null && got !== THREW) c.t(got.pool === null || want.pool !== null, `${label}: names no pool`);
  };

  /* R: the three refusals, with a positive control built from the SAME output */
  const IDENT = new Uint8Array(32);
  IDENT[0] = 1; /* the identity, y = 1 */
  const Dident = IDENT; /* 8·(a·identity) is the identity */
  const keyI = V.derivedKey(Dident, 0, W.spend);
  const tagI = V.viewTagOf(Dident, 0);
  const idTx = (Rb) => ({ vout: vout([{ key: b2h(keyI), tag: b2h([tagI]) }]), extra: Array.from(cat(x1(Rb), x2(8))) });
  c.eq(prove(idTx(IDENT), TS, regW).pool, 'testpoola', 'control: R = identity (y=1, canonical) with an output derived from D = identity PROVES');
  const yP1 = bigLE32(PF + 1n); /* y = p + 1 ≡ 1: non-canonical identity */
  const yP = bigLE32(PF); /* y = p ≡ 0 */
  const signX0 = Uint8Array.from(IDENT);
  signX0[31] |= 0x80; /* y = 1, x = 0, sign bit set */
  const yM1 = bigLE32(PF - 1n); /* y = -1: x = 0 */
  const yM1s = Uint8Array.from(yM1);
  yM1s[31] |= 0x80;
  const bs = base('1.2', 8, 0, 1);
  check('R with y >= p (p+1, a non-canonical identity)', idTx(yP1), none(bs));
  check('R with y = p exactly', idTx(yP), none(bs));
  check('R with x = 0 and the sign bit set (y = 1)', idTx(signX0), none(bs));
  check('R with x = 0 and the sign bit set (y = -1)', idTx(yM1s), none(bs));
  c.eq([V.decodePoint(yP1), V.decodePoint(yP), V.decodePoint(signX0), V.decodePoint(yM1s)], [null, null, null, null], 'decodePoint refuses y>=p (twice) and x=0 with the sign bit (twice)');
  c.t(V.decodePoint(yM1) !== null, 'control: y = -1 with the sign bit CLEAR is a valid point (x = 0)');
  /* an off-curve R: a y with no x, found by the oracle's own Euler test */
  let yOff = 2n;
  while (xFromY(yOff, 0) !== null) yOff++;
  const offR = bigLE32(yOff);
  c.eq(V.decodePoint(offR), null, `decodePoint refuses y = ${yOff} (no x on the curve)`);
  check('R off the curve', idTx(offR), none(bs));
  c.t(xFromY(yOff, 0) === null && V.decodePoint(offR) === null, 'the oracle and the module agree that y has no x');
  /* decodePoint on junk */
  c.eq([V.decodePoint(new Uint8Array(33)), V.decodePoint(new Uint8Array(31)), V.decodePoint(null), V.decodePoint('x'), V.decodePoint([1, 2, 300])], [null, null, null, null, null], 'decodePoint refuses a 33-byte array, a short array, null, a string and non-bytes');
  /* every valid R still decodes (no false refusal): the 5 registry A keys */
  for (let i = 0; i < 5; i++) c.t(V.decodePoint(regAddr(i).view) !== null && V.decodePoint(regAddr(i).spend) !== null, `${IDS[i]}: its address keys decode as points`);

  /* extra cut mid-field, for every tag type */
  const R32 = good.txPub;
  const cuts = {
    'tag 1 with 31 of 32 bytes': [1, ...R32.slice(0, 31)],
    'tag 1 with no bytes': [1],
    'tag 2 with no length byte': [...x1(R32), 2],
    'tag 2 length 8 with 7 bytes': [...x1(R32), 2, 8, ...rbytes(7)],
    'tag 2 length 1 with 0 bytes': [...x1(R32), 2, 1],
    'tag 3 with no length byte': [...x1(R32), 3],
    'tag 3 length 33 with 32 bytes': [...x1(R32), 3, 33, ...rbytes(32)],
    'tag 4 with no count byte': [...x1(R32), 4],
    'tag 4 count 1 with 31 bytes': [...x1(R32), 4, 1, ...rbytes(31)],
    'tag 4 count 2 with 63 bytes': [...x1(R32), 4, 2, ...rbytes(63)],
    'a good tag then a cut one': [...x1(R32), ...x2(8), 3],
  };
  for (const [name, ex] of Object.entries(cuts)) {
    check(`extra cut: ${name}`, { vout: good.tx.vout, extra: ex }, NULLISH);
    c.eq(V.parseExtra(ex), null, `parseExtra: ${name} is null`);
  }
  /* length byte 0x80 and above, with the bytes PRESENT, vs 0x7f accepted */
  check('tag 2 length 0x80 (128 bytes present)', { vout: good.tx.vout, extra: [...x1(R32), 2, 0x80, ...rbytes(128)] }, NULLISH);
  check('tag 2 length 0xff', { vout: good.tx.vout, extra: [...x1(R32), 2, 0xff, ...rbytes(255)] }, NULLISH);
  check('tag 3 length 0x80 (128 bytes present)', { vout: good.tx.vout, extra: [...x1(R32), 3, 0x80, ...rbytes(128)] }, NULLISH);
  check('tag 4 count 0x80 (4096 bytes present)', { vout: good.tx.vout, extra: [...x1(R32), 4, 0x80, ...rbytes(4096)] }, NULLISH);
  const ok7f = prove({ vout: good.tx.vout, extra: [...x1(R32), 2, 0x7f, ...rbytes(127)] }, TS, regW);
  c.eq(ok7f && [ok7f.pool, ok7f.nonce], ['testpoola', 127], 'control: tag 2 with length 0x7f (127) is read and proves, nonce 127');
  const ok3 = prove({ vout: good.tx.vout, extra: [...x1(R32), 3, 0x7f, ...rbytes(127)] }, TS, regW);
  c.eq(ok3 && [ok3.pool, ok3.tags, ok3.mm], ['testpoola', '1.3', 1], 'control: tag 3 with length 0x7f is read');
  const ok4 = prove({ vout: good.tx.vout, extra: [...x1(R32), 4, 0x7f, ...rbytes(32 * 127)] }, TS, regW);
  c.eq(ok4 && [ok4.pool, ok4.tags], ['testpoola', '1.4'], 'control: tag 4 with count 0x7f is read');
  /* tag 0x04, well formed: read, counted, not a failure */
  const with4 = prove({ vout: good.tx.vout, extra: [...x1(R32), ...x4(2), ...x2(8)] }, TS, regW);
  c.eq(with4 && [with4.pool, with4.tags, with4.nonce, with4.mm], ['testpoola', '1.4.2', 8, 0], 'tag 4 (two additional keys) well-formed: read, counted in the tag order, and the next field still reads');
  const pe4 = V.parseExtra([...x1(R32), ...x4(2), ...x2(8)]);
  c.eq(pe4 && [pe4.additional.length, pe4.tags.join('.')], [2, '1.4.2'], 'parseExtra: two additional keys, tags 1.4.2');
  const with40 = prove({ vout: good.tx.vout, extra: [...x1(R32), 4, 0, ...x2(8)] }, TS, regW);
  c.eq(with40 && [with40.pool, with40.tags], ['testpoola', '1.4.2'], 'tag 4 with count 0: read, counted');
  /* padding, nonce and merge-mining counts, first txpub and first nonce win */
  const pad = prove({ vout: good.tx.vout, extra: [...x1(R32), 0, 0, ...x2(8)] }, TS, regW);
  c.eq(pad && [pad.pool, pad.tags], ['testpoola', '1.0.0.2'], 'padding bytes are counted in the tag order');
  const two = prove({ vout: good.tx.vout, extra: [...x1(R32), 2, 8, ...rbytes(8), 2, 12, ...rbytes(12), 3, 2, 1, 2, 3, 3, 1, 2, 3] }, TS, regW);
  c.eq(two && [two.nonce, two.mm, two.tags], [8, 2, '1.2.2.3.3'], 'two extra nonces and two merge-mining tags: the first nonce (8) is kept, mm counts both, the tag order keeps all');
  const twoPub = prove({ vout: good.tx.vout, extra: [...x1(rbytes(32).map((x, i) => (i === 31 ? x & 0x7f : x))), ...x1(R32), ...x2(8)] }, TS, regW);
  c.eq(twoPub && twoPub.pool, null, 'two tx public keys: the FIRST is the one read (a wrong first R proves nothing)');
  const twoPubOk = prove({ vout: good.tx.vout, extra: [...x1(R32), ...x1(rbytes(32)), ...x2(8)] }, TS, regW);
  c.eq(twoPubOk && twoPubOk.pool, 'testpoola', 'two tx public keys: the true one first proves');
  /* no tx public key at all */
  check('extra with no tag 1', { vout: good.tx.vout, extra: x2(8) }, none(base('2', 8, 0, 1)));
  check('extra empty', { vout: good.tx.vout, extra: [] }, none(base('', null, 0, 1)));
  /* unknown tags */
  for (const t of [5, 6, 0x7f, 0x80, 0xff]) check(`unknown tag 0x${t.toString(16)}`, { vout: good.tx.vout, extra: [...x1(R32), t, 0] }, NULLISH);
  check('an unknown tag first', { vout: good.tx.vout, extra: [9, ...x1(R32)] }, NULLISH);
  /* extra of the wrong type or with a non-byte value */
  for (const [name, ex] of [
    ['a value of 256', [...x1(R32), 2, 8, 256, 1, 1, 1, 1, 1, 1, 1]],
    ['a negative value', [...x1(R32), -1]],
    ['-1 as a nonce data byte (255 when truncated to a byte)', [...x1(R32), 2, 8, -1, 0, 0, 0, 0, 0, 0, 0]],
    ['256 as a nonce data byte (0 when truncated)', [...x1(R32), 2, 8, 256, 0, 0, 0, 0, 0, 0, 0]],
    ['a fraction', [...x1(R32), 0.5]],
    ['a string element', [...x1(R32), '2']],
    ['a null element', [...x1(R32), null]],
    ['NaN', [...x1(R32), NaN]],
    ['a sparse array', (() => { const a = [...x1(R32), 0, 0]; delete a[5]; return a; })()],
    ['a string instead of an array', b2h(R32)],
    ['a number', 5],
    ['null', null],
    ['undefined', undefined],
    ['an object', { length: 3 }],
  ]) check(`extra with ${name}`, { vout: good.tx.vout, extra: ex }, NULLISH);
  c.eq(prove({ vout: good.tx.vout }, TS, regW), null, 'no extra field at all: unreadable');
  const typed = prove({ vout: good.tx.vout, extra: Uint8Array.from(good.tx.extra) }, TS, regW);
  c.eq(typed && typed.pool, 'testpoola', 'extra as a Uint8Array is read the same');

  /* vout */
  check('empty vout', { vout: [], extra: good.tx.extra }, NULLISH);
  check('missing vout', { extra: good.tx.extra }, NULLISH);
  check('vout not an array', { vout: { 0: good.tx.vout[0], length: 1 }, extra: good.tx.extra }, NULLISH);
  check('an output with no target', { vout: [{ amount: 0 }], extra: good.tx.extra }, NULLISH);
  check('an output with an empty target', { vout: [{ amount: 0, target: {} }], extra: good.tx.extra }, NULLISH);
  check('an output with a null target', { vout: [{ amount: 0, target: null }], extra: good.tx.extra }, NULLISH);
  check('a null output', { vout: [null], extra: good.tx.extra }, NULLISH);
  check('a numeric output', { vout: [7], extra: good.tx.extra }, NULLISH);
  check('a key that is not hex', { vout: vout([{ key: 'zz'.repeat(32) }]), extra: good.tx.extra }, NULLISH);
  check('a key one character short', { vout: vout([{ key: rkey().slice(1) }]), extra: good.tx.extra }, NULLISH);
  check('an upper-case hex key', { vout: vout([{ key: rkey().toUpperCase().replace(/[0-9]/g, 'A') }]), extra: good.tx.extra }, NULLISH);
  check('a numeric key', { vout: [{ target: { key: 5 } }], extra: good.tx.extra }, NULLISH);
  check('a tagged key with a 1-character view tag', { vout: [{ target: { tagged_key: { key: rkey(), view_tag: 'a' } } }], extra: good.tx.extra }, NULLISH);
  check('a tagged key with a 3-character view tag', { vout: [{ target: { tagged_key: { key: rkey(), view_tag: 'abc' } } }], extra: good.tx.extra }, NULLISH);
  check('a tagged key with a non-hex view tag', { vout: [{ target: { tagged_key: { key: rkey(), view_tag: 'zz' } } }], extra: good.tx.extra }, NULLISH);
  check('a tagged key with a null key', { vout: [{ target: { tagged_key: { key: null, view_tag: '00' } } }], extra: good.tx.extra }, NULLISH);
  check('a null tagged_key', { vout: [{ target: { tagged_key: null } }], extra: good.tx.extra }, NULLISH);
  check('a null tagged_key beside a valid plain key is not read as the plain form', { vout: [{ target: { tagged_key: null, key: rkey() } }], extra: good.tx.extra }, NULLISH);
  check('one good output and one without a key', { vout: [good.tx.vout[0], { amount: 0, target: {} }], extra: good.tx.extra }, NULLISH);
  /* the miner transaction itself */
  for (const [name, tx] of [['null', null], ['undefined', undefined], ['a string', 'tx'], ['a number', 5], ['an array', []], ['true', true]]) check(`minerTx is ${name}`, tx, NULLISH);
  /* getters that throw, at every depth */
  const thrower = () => { throw new Error('boom'); };
  check('a getter that throws on vout', { get vout() { return thrower(); }, extra: good.tx.extra }, NULLISH);
  check('a getter that throws on extra', { vout: good.tx.vout, get extra() { return thrower(); } }, NULLISH);
  check('a getter that throws on a target', { vout: [{ get target() { return thrower(); } }], extra: good.tx.extra }, NULLISH);
  check('a getter that throws on a key', { vout: [{ target: { get key() { return thrower(); } } }], extra: good.tx.extra }, NULLISH);
  check('a getter that throws on tagged_key', { vout: [{ target: { get tagged_key() { return thrower(); } } }], extra: good.tx.extra }, NULLISH);
  const arr = [1, 2, 3];
  Object.defineProperty(arr, 0, { get: thrower });
  check('an extra array with a throwing element', { vout: good.tx.vout, extra: arr }, NULLISH);
  c.eq(V.parseExtra(arr), null, 'parseExtra on the same: null');
  /* the registry */
  for (const [name, reg] of [['null', null], ['undefined', undefined], ['a string', 'registry'], ['a number', 7], ['an object', { 0: W.entry(), length: 1 }], ['empty', []]]) {
    check(`registry is ${name}`, good.tx, none(goodBase), reg);
  }
  check('registry holds junk only', good.tx, none(goodBase), [null, 5, 'x', {}, [], { id: 'a' }, { id: 'a', wallets: 'no' }, { id: 'p2pool', wallets: [] }]);
  const junkPlus = [null, 5, 'x', {}, W.entry()];
  check('registry holds junk AND the real entry: the junk is skipped, the entry still proves', good.tx, { pool: 'testpoola', evidence: 'viewkey', wallet: 0, outputIndex: 0, viewTag: good.outs[0].tag, ...goodBase }, junkPlus);
  const bad = W.entry();
  bad.wallets = [{ address: W.address, viewKey: WX.viewKey }];
  check('registry entry whose key does not match its address (gate drops it)', good.tx, none(goodBase), [bad]);
  const thrw = { id: 'thrower', get wallets() { return thrower(); } };
  check('registry holds an entry with a throwing getter, then the real one', good.tx, { pool: 'testpoola', evidence: 'viewkey', wallet: 0, outputIndex: 0, viewTag: good.outs[0].tag, ...goodBase }, [thrw, W.entry()]);
  /* a ceiling on the outputs examined: above it, unreadable */
  const manyOuts = (n) => Array.from({ length: n }, () => ({ key: rkey(), tag: rtag() }));
  check(`${V.MAX_PAYOUT_OUTPUTS} outputs (the ceiling) are read`, { vout: vout(manyOuts(V.MAX_PAYOUT_OUTPUTS)), extra: good.tx.extra }, none(base('1.2', 8, 0, V.MAX_PAYOUT_OUTPUTS)), [W.entry({ coinbasePayouts: true })]);
  check(`${V.MAX_PAYOUT_OUTPUTS + 1} outputs, not P2Pool-shaped, are unreadable`, { vout: vout(manyOuts(V.MAX_PAYOUT_OUTPUTS + 1)), extra: good.tx.extra }, NULLISH, [W.entry({ coinbasePayouts: true })]);
  check(`${V.MAX_PAYOUT_OUTPUTS + 5} outputs with tags 1.2.3 are still shape (decided before the ceiling)`, { vout: vout(manyOuts(V.MAX_PAYOUT_OUTPUTS + 5)), extra: cat(x1(R32), x2(4), x3(4)) }, { pool: 'p2pool', evidence: 'shape', wallet: null, outputIndex: null, viewTag: null, tags: '1.2.3', nonce: 4, mm: 1, outputs: V.MAX_PAYOUT_OUTPUTS + 5 });
  c.eq(V.MAX_PAYOUT_OUTPUTS, 256, 'the ceiling constant is 256');
  /* an internal read ceiling far above any real coinbase: one over it is unreadable, even for the shape form */
  const same = { amount: 0, target: { key: rkey() } };
  const shapeEx = Array.from(cat(x1(R32), x2(4), x3(4)));
  const at100k = prove({ vout: new Array(100000).fill(same), extra: shapeEx }, TS, regW);
  c.eq(at100k && [at100k.evidence, at100k.outputs], ['shape', 100000], '100,000 outputs (the read ceiling) are still read');
  check('100,001 outputs are unreadable', { vout: new Array(100001).fill(same), extra: shapeEx }, NULLISH);
  /* nothing above threw: the harness records any throw as THREW and every check compared against it */
  c.t(!PROOFS.includes(THREW), 'no proveCoinbase call threw');
});

/* ── V10 · P2Pool-shaped coinbase holding a registry output ──────────── */
await runCase('V10 P2Pool-shaped coinbase holding a REAL proving output is shape, never viewkey; one output with tags 1.2.3 is not shape', async (c) => {
  const fullTail = (txPub) => cat(x1(txPub), x2(4), x3(8)); /* tags 1.2.3 */
  for (const payouts of [true, false]) {
    for (const at of [0, 1, 2]) {
      const cb = coinbase(W, { n: 3, at, head: null });
      const ex = Array.from(fullTail(cb.txPub));
      const tx = { vout: cb.tx.vout, extra: ex };
      const reg = [W.entry({ coinbasePayouts: payouts })];
      /* positive control: the same outputs under a non-shaped extra PROVE when allowed (payouts) */
      const ctrl = prove({ vout: cb.tx.vout, extra: Array.from(cat(x1(cb.txPub), x2(4))) }, TS, reg);
      c.eq(ctrl && ctrl.pool, payouts ? 'testpoola' : null, `control (coinbasePayouts ${payouts}, output ${at}, tags 1.2): ${payouts ? 'proves' : 'is unattributed'}`);
      const got = prove(tx, TS, reg);
      c.eq(got, { pool: 'p2pool', evidence: 'shape', wallet: null, outputIndex: null, viewTag: null, tags: '1.2.3', nonce: 4, mm: 1, outputs: 3 }, `coinbasePayouts ${payouts}, paying output ${at} of 3, tags 1.2.3: shape, never viewkey`);
    }
  }
  /* two outputs is enough */
  const cb2 = coinbase(W, { n: 2, at: 0 });
  c.eq(prove({ vout: cb2.tx.vout, extra: Array.from(fullTail(cb2.txPub)) }, TS, [W.entry({ coinbasePayouts: true })]).evidence, 'shape', 'two outputs with tags 1.2.3: shape');
  /* ONE output with tags 1.2.3 is not shape */
  const one = coinbase(W, { n: 1, at: 0 });
  const t1 = prove({ vout: one.tx.vout, extra: Array.from(fullTail(one.txPub)) }, TS, [W.entry()]);
  c.eq(t1 && [t1.pool, t1.evidence, t1.tags, t1.outputs], ['testpoola', 'viewkey', '1.2.3', 1], 'ONE output with tags 1.2.3 and a proving output: viewkey, not shape');
  const none1 = coinbase(W, { n: 1, at: 0, payTo: WX });
  const t2 = prove({ vout: none1.tx.vout, extra: Array.from(fullTail(none1.txPub)) }, TS, [W.entry()]);
  c.eq(t2 && [t2.pool, t2.evidence], [null, null], 'ONE output with tags 1.2.3 that pays nobody in the registry: unattributed, not shape');
  c.eq(V.isP2PoolShape({ vout: one.tx.vout, extra: Array.from(fullTail(one.txPub)) }), false, 'isP2PoolShape: one output is false');
  /* near-misses of the tag order are not shape */
  for (const [name, ex] of [
    ['1.3.2', [...x1(one.txPub), ...x3(4), ...x2(4)]],
    ['2.1.3', [...x2(4), ...x1(one.txPub), ...x3(4)]],
    ['1.2', [...x1(one.txPub), ...x2(4)]],
    ['1.2.3.3', [...x1(one.txPub), ...x2(4), ...x3(4), ...x3(4)]],
    ['1.2.3.4', [...x1(one.txPub), ...x2(4), ...x3(4), ...x4(1)]],
    ['1.0.2.3', [...x1(one.txPub), 0, ...x2(4), ...x3(4)]],
    ['1.2.2.3', [...x1(one.txPub), ...x2(4), ...x2(4), ...x3(4)]],
  ]) {
    const got = prove({ vout: cb2.tx.vout, extra: ex }, TS, [W.entry({ coinbasePayouts: true })]);
    c.t(got !== null && got.evidence !== 'shape' && got.pool !== 'p2pool', `two outputs with tags ${name}: not shape (got ${show(got && [got.pool, got.evidence])})`);
    c.eq(V.isP2PoolShape({ vout: cb2.tx.vout, extra: ex }), false, `isP2PoolShape false for tags ${name}`);
  }
  /* shape is decided before R is looked at: an undecodable R does not turn it into null */
  const offR = bigLE32((() => { let y = 2n; while (xFromY(y, 0) !== null) y++; return y; })());
  c.eq(prove({ vout: cb2.tx.vout, extra: Array.from(fullTail(offR)) }, TS, [W.entry({ coinbasePayouts: true })]).evidence, 'shape', 'shape does not read R: an off-curve R still gives shape');
});

/* ── V11 · two-output, not P2Pool-shaped: coinbasePayouts decides ─────── */
await runCase('V11 two-output coinbase, not P2Pool-shaped: non-payout pool -> unattributed, coinbasePayouts pool -> that pool with the right outputIndex', async (c) => {
  for (const at of [0, 1]) {
    const cb = coinbase(W, { n: 2, at });
    const noPay = prove(cb.tx, TS, [W.entry({ coinbasePayouts: false })]);
    c.eq(noPay, none(base('1.2', 8, 0, 2)), `paying output ${at} of 2, pool NOT coinbasePayouts: unattributed`);
    const pay = prove(cb.tx, TS, [W.entry({ coinbasePayouts: true })]);
    c.eq(pay, { pool: 'testpoola', evidence: 'viewkey', wallet: 0, outputIndex: at, viewTag: cb.outs[at].tag, tags: '1.2', nonce: 8, mm: 0, outputs: 2 }, `paying output ${at} of 2, coinbasePayouts pool: that pool, outputIndex ${at}`);
  }
  /* strictly boolean true: truthy look-alikes do not unlock a multi-output proof */
  const cb = coinbase(W, { n: 2, at: 1 });
  for (const v of [1, 'true', 'yes', {}, [], undefined, null]) {
    c.eq(prove(cb.tx, TS, [W.entry({ coinbasePayouts: v })]).pool, null, `coinbasePayouts ${show(v)} is not true: unattributed`);
  }
  /* a registry mixing a payout pool and a non-payout pool: only the right one can name it */
  const mix = [W2.entry({ coinbasePayouts: false }), W.entry({ coinbasePayouts: true })];
  c.eq(prove(cb.tx, TS, mix).pool, 'testpoola', 'a non-payout pool listed first does not hide the payout pool');
  /* the real registry: ownblock is the only coinbasePayouts entry, and it needs its own output */
  const own = coinbase(W, { n: 3, at: 2 });
  c.eq(prove(own.tx, TS, REG).pool, null, 'the five real entries prove nothing of a test wallet\'s three-output coinbase');
  /* a third output with several non-paying outputs before the paying one */
  const far = coinbase(W, { n: 5, at: 4 });
  c.eq(prove(far.tx, TS, [W.entry({ coinbasePayouts: true })]).outputIndex, 4, 'output 4 of 5 is found');
  /* the paying output can be the only one tagged right, and untagged outputs mix in */
  const mixTag = coinbase(W, { n: 3, at: 1, tagged: false });
  c.eq(prove(mixTag.tx, TS, [W.entry({ coinbasePayouts: true })]).outputIndex, 1, 'untagged (pre-view-tag) outputs prove by the full derivation');
});

/* ── V12 · enabled, window bounds, unusable timestamps, wallet index ──── */
await runCase('V12 disabled proves nothing (but passes the gate) · from inclusive, until exclusive · unusable timestamp · wallet 1', async (c) => {
  const cb = coinbase(W, { n: 1, at: 0 });
  const proves = (entry, ...ts) => prove(cb.tx, ts.length > 0 ? ts[0] : TS, [entry]); /* an explicit undefined must reach the prover */
  /* enabled */
  c.eq(proves(W.entry()).pool, 'testpoola', 'control: the enabled entry proves');
  const dis = W.entry({ enabled: false });
  c.eq(proves(dis), none(base('1.2', 8, 0, 1)), 'enabled: false proves nothing');
  c.eq(V.checkRegistry([dis]).valid.length, 1, 'a disabled entry is still ACCEPTED by checkRegistry');
  for (const v of [1, 'true', 'yes', {}, undefined, null, 0]) c.eq(proves(W.entry({ enabled: v })).pool, null, `enabled ${show(v)} (not the boolean true) proves nothing`);
  /* edited in place: never judged from a stale prepared copy */
  const live = [W.entry()];
  c.eq(prove(cb.tx, TS, live).pool, 'testpoola', 'in place: enabled, proves');
  live[0].enabled = false;
  c.eq(prove(cb.tx, TS, live).pool, null, 'in place: the same array edited to disabled now proves nothing');
  live[0].enabled = true;
  c.eq(prove(cb.tx, TS, live).pool, 'testpoola', 'in place: and back to enabled proves again');
  live[0].wallets = [{ address: W.address, viewKey: WX.viewKey }];
  c.eq(prove(cb.tx, TS, live).pool, null, 'in place: a swapped view key (gate fails) proves nothing');
  live[0].wallets = [{ address: W.address, viewKey: W.viewKey }];
  c.eq(prove(cb.tx, TS, live).pool, 'testpoola', 'in place: the key restored, proves again');
  live[0].wallets[0].from = TS + 1;
  c.eq(prove(cb.tx, TS, live).pool, null, 'in place: a window added to the SAME wallet object afterwards is honoured');
  live[0].wallets[0].from = TS;
  live[0].wallets[0].until = TS;
  c.eq(prove(cb.tx, TS, live).pool, null, 'in place: from = until is no longer a valid wallet (gate drops it)');
  delete live[0].wallets[0].until;
  delete live[0].wallets[0].from;
  live[0].wallets[0].until = TS;
  c.eq(prove(cb.tx, TS, live).pool, null, 'in place: until = the block time excludes it');
  live[0].wallets[0].until = TS + 1;
  c.eq(prove(cb.tx, TS, live).pool, 'testpoola', 'in place: until moved one second later includes it');

  /* from inclusive, until exclusive */
  const from = 5000;
  const until = 9000;
  const win = (o) => W.entry({ wallets: [{ address: W.address, viewKey: W.viewKey, ...o }] });
  const both = win({ from, until });
  c.eq(V.checkRegistry([both]).valid.length, 1, 'a wallet with from and until passes the gate');
  for (const [ts, want] of [[from - 1, null], [from, 'testpoola'], [from + 1, 'testpoola'], [until - 1, 'testpoola'], [until, null], [until + 1, null], [0, null], [Number.MAX_SAFE_INTEGER, null]]) {
    c.eq(proves(both, ts).pool, want, `window [${from}, ${until}) at ${ts}: ${want ? 'proves' : 'nothing'}`);
  }
  c.eq(proves(win({ from }), from - 1).pool, null, 'from only: one second before from');
  c.eq(proves(win({ from }), from).pool, 'testpoola', 'from only: exactly from (inclusive)');
  c.eq(proves(win({ from }), Number.MAX_SAFE_INTEGER).pool, 'testpoola', 'from only: unbounded above');
  c.eq(proves(win({ until }), until - 1).pool, 'testpoola', 'until only: one second before until');
  c.eq(proves(win({ until }), until).pool, null, 'until only: exactly until (exclusive)');
  c.eq(proves(win({ until }), 0).pool, 'testpoola', 'until only: unbounded below');
  c.eq(proves(win({ from: 0 }), 0).pool, 'testpoola', 'from 0 is a bound (inclusive at 0)');
  c.eq(proves(win({ until: 0 }), 0).pool, null, 'until 0 is a bound and excludes 0');
  /* a bounded wallet with a timestamp it cannot use proves nothing; an unbounded one does */
  for (const bad of [undefined, null, NaN, Infinity, -Infinity, '6000', 6000.5, {}, [], true]) {
    c.eq(proves(both, bad).pool, null, `bounded wallet, timestamp ${show(bad)}: proves nothing`);
    c.eq(proves(win({ from }), bad).pool, null, `from-only wallet, timestamp ${show(bad)}: proves nothing`);
    c.eq(proves(win({ until }), bad).pool, null, `until-only wallet, timestamp ${show(bad)}: proves nothing`);
    c.eq(proves(W.entry(), bad).pool, 'testpoola', `unbounded wallet, timestamp ${show(bad)}: still proves`);
  }
  /* window validity at the gate */
  for (const [name, o, reason] of [
    ['from = until', { from: 100, until: 100 }, 'from not before until'],
    ['from > until', { from: 200, until: 100 }, 'from not before until'],
    ['negative from', { from: -1 }, 'bad from'],
    ['fractional from', { from: 1.5 }, 'bad from'],
    ['string from', { from: '5' }, 'bad from'],
    ['null from', { from: null }, 'bad from'],
    ['NaN until', { until: NaN }, 'bad until'],
    ['negative until', { until: -5 }, 'bad until'],
    ['string until', { until: '5' }, 'bad until'],
    ['Infinity until', { until: Infinity }, 'bad until'],
  ]) {
    c.eq(V.checkRegistry([win(o)]).dropped, [{ id: 'testpoola', reason }], `window ${name}: dropped with "${reason}"`);
  }
  /* a second wallet reports wallet: 1, and rotation by window picks the right index */
  const two = W.entry({ wallets: [{ address: W2.address, viewKey: W2.viewKey }, { address: W.address, viewKey: W.viewKey }] });
  const r2 = prove(cb.tx, TS, [two]);
  c.eq([r2.pool, r2.wallet, r2.outputIndex], ['testpoola', 1, 0], 'paid to the SECOND wallet: wallet 1');
  const cbB = coinbase(W2, { n: 1, at: 0 });
  c.eq(prove(cbB.tx, TS, [two]).wallet, 0, 'paid to the FIRST wallet: wallet 0');
  const rot = W.entry({ wallets: [{ address: W2.address, viewKey: W2.viewKey, until: 1000 }, { address: W.address, viewKey: W.viewKey, from: 1000 }] });
  c.eq(V.checkRegistry([rot]).valid.length, 1, 'a rotating pair of wallets passes the gate');
  c.eq(prove(cb.tx, 999, [rot]).pool, null, 'rotation: the new wallet before its from proves nothing');
  c.eq(prove(cb.tx, 1000, [rot]).wallet, 1, 'rotation: the new wallet at its from is wallet 1');
  c.eq(prove(cbB.tx, 999, [rot]).wallet, 0, 'rotation: the old wallet before its until is wallet 0');
  c.eq(prove(cbB.tx, 1000, [rot]).pool, null, 'rotation: the old wallet at its until proves nothing');
});

/* ── V13 · no view key leaks from a proof ─────────────────────────────── */
await runCase('V13 no view key leaks from any proof of V5-V12 (registry or test wallets), with a planted-needle positive control', async (c) => {
  const scan = (text) => {
    const hits = [];
    for (const [hexv, label] of SECRET_LABELS) if (text.includes(hexv)) hits.push(label);
    return hits;
  };
  /* the detector, shown to see what it is for */
  c.eq(scan(JSON.stringify({ pool: 'x', note: regVK(0) })), ['registry:supportxmr'], 'control: a planted registry key is flagged');
  c.eq(scan(JSON.stringify({ pool: 'x', note: b2h(h2b(W.viewKey).reverse()) })), ['test:testpoola(reversed)'], 'control: a planted REVERSED test-wallet key is flagged');
  c.eq(scan(JSON.stringify({ pool: 'x', note: 'clean' })), [], 'control: a clean result is not flagged');
  /* the sample is not empty, and it holds real proofs, so "nothing found" is a measurement */
  const results = PROOFS.filter((r) => r !== null && r !== THREW);
  c.t(PROOFS.length >= 2000, `${PROOFS.length} proof results were recorded from V5-V12`);
  c.t(results.filter((r) => r.evidence === 'viewkey').length >= 700, `${results.filter((r) => r.evidence === 'viewkey').length} of them are viewkey proofs`);
  c.t(results.filter((r) => r.evidence === 'shape').length >= 5, 'and some are shape results');
  c.t(results.filter((r) => r.pool === null).length >= 500, 'and some are "read, nothing proves"');
  c.eq(results.filter((r) => r.pool !== null && r.pool !== 'p2pool' && IDS.includes(r.pool)).length > 0, true, 'and registry pools were named');
  const text = JSON.stringify(PROOFS);
  c.eq(scan(text), [], 'no registry or test-wallet view key (either byte order) appears in the JSON of any result');
  /* the shape of a result is exactly nine fields, none of them a key */
  const keysets = new Set(results.map((r) => Object.keys(r).join(',')));
  c.eq([...keysets], ['pool,evidence,wallet,outputIndex,viewTag,tags,nonce,mm,outputs'], 'every result has exactly the nine documented fields');
  for (const r of results.slice(0, 5000)) {
    if (typeof r.viewTag === 'string' && r.viewTag.length !== 2) c.t(false, 'a viewTag that is not 2 hex characters');
    if (r.wallet !== null && !Number.isInteger(r.wallet)) c.t(false, 'a wallet that is not an index');
  }
  /* the decimal form of a scalar is not in the output either */
  const decim = [leBig(regVKbytes(0)).toString(), W.a.toString()];
  c.t(decim.every((d) => !text.includes(d)), 'no decimal form of a view scalar appears');
  /* and the registry module's own JSON does not leak into a proof when passed through: a result does not alias the entry */
  const r1 = prove(realTx(BLK[3832930]), TS, REG);
  c.t(r1 !== REG[0] && !Object.values(r1).includes(REG[0]) && !Object.values(r1).includes(REG[0].wallets), 'a result does not alias the registry entry');
});

/* ── V14 · cost ───────────────────────────────────────────────────────── */
await runCase('V14 cost · mean per block over 200 warm calls on block 929 (worst case, no match) with five entries is under 60 ms', async (c) => {
  const tx = { vout: vout([{ key: B929.key, tag: B929.tag }]), extra: Array.from(h2b(B929.extra)) };
  const first = prove(tx, TS, REG, false);
  c.eq(first && first.pool, null, 'block 929 against all five entries proves nobody (so every wallet was tried)');
  for (let i = 0; i < 10; i++) prove(tx, TS, REG, false);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 200; i++) V.proveCoinbase(tx, TS, REG);
  const mean = Number(process.hrtime.bigint() - t0) / 1e6 / 200;
  c.t(mean < 60, `mean ${mean.toFixed(2)} ms per block >= 60 ms`);
  R.info(`V14: mean ${mean.toFixed(2)} ms per block (200 warm calls, block 929, five entries, ceiling 60 ms)`);
});

process.exitCode = R.finish();
