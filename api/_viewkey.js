/* api/_viewkey.js — the view-key prover (XMRIRISH-20261221-25, Part A).

   Decides, from a miner transaction alone, which registry pool a block's reward
   was paid to: re-derive the coinbase output from the pool's published address
   and private VIEW key, and compare it with the output key on chain. Nothing here
   spends, signs or holds anything that can spend: a view key can only recognise
   an output, and a pool that publishes one has chosen to let anyone do exactly
   this.

   Underscore-prefixed so Vercel excludes it from serverless routing. CommonJS,
   `'use strict'`, no dependency, no network, no store, no environment access, no
   logging. Node built-ins only, and in fact none: Keccak-256, the Ed25519 field
   and group arithmetic (BigInt) and Monero base58 are written out here from their
   published rules. Node has no Keccak-256 digest (`sha3-256` is a different hash:
   padding byte 0x06, where Keccak uses 0x01).

   NEVER THROWS. Every export catches internally. A bad input is `null` / `false` /
   "no proof"; an exception, a repaired value or a name is never what a bad input
   produces. Constant time is NOT a goal: every input is public.

   LOAD COST. Nothing heavy runs at `require`. The curve constants, the Keccak
   tables and the fixed-base table for G are built lazily, on first use.

   WHAT A PROOF IS (the method; `proveCoinbase` reads the extra field and tests
   the P2Pool shape first, and applies the authorship rule before it derives
   anything):
     1. `decodeAddress` — Monero base58, 95 characters, 69 bytes: network byte 18
        (a standard address; 42 subaddress and 19 integrated are refused), spend
        key B, view key A, a 4-byte Keccak-256 checksum.
     2. `checkRegistry` — with `a` the view key read little-endian and reduced
        mod l, `a·G` must equal the address's A. An entry that fails is dropped.
     3. `parseExtra` — tx_extra tag by tag; anything unreadable is "unreadable".
     4. `derivation` — D = 8·(a·R), R the transaction public key.
     5. `viewTagOf` — first byte of Keccak-256("view_tag" ‖ D ‖ varint(i)).
     6. `derivedKey` — P' = Hs(D ‖ varint(i))·G + B. Equal bytes with the output
        key: the output pays the pool.
     7. AUTHORSHIP, which is the load-bearing rule: a match names the pool only
        when the coinbase has exactly ONE output, or the entry is marked
        `coinbasePayouts` and the coinbase is not P2Pool-shaped (more than one
        output and tx_extra tags exactly 1,2,3). A registry pool's output inside
        a P2Pool-shaped coinbase is a payout, never authorship: such a block is
        reported as `shape` and no derivation is run on it at all.

   The point type is internal (`Pt`): `decodePoint` returns one, `encodePoint` and
   `scalarMult*` accept one, and nothing else should construct it.
*/
'use strict';

const P = (1n << 255n) - 19n;
const L = (1n << 252n) + 27742317777372353535851937790883648493n;
const MASK255 = (1n << 255n) - 1n;

/* Not examined above this many outputs (bounds CPU against a hostile node). */
const MAX_PAYOUT_OUTPUTS = 256;
/* An internal read ceiling, far above anything a real coinbase carries; above it
   the miner transaction is "unreadable" rather than walked. */
const MAX_VOUT_READ = 100000;

/* ============================================================ byte helpers */

const HEXCH = [];
for (let i = 0; i < 256; i++) HEXCH.push((i < 16 ? '0' : '') + i.toString(16));

/* A Uint8Array, or an array whose every slot is an integer 0..255. A hole is
   `undefined` to an index read, so it fails. Returns a Uint8Array or null. */
function asBytes(b) {
  if (b instanceof Uint8Array) return b;
  if (!Array.isArray(b)) return null;
  const n = b.length;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const v = b[i];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 255) return null;
    out[i] = v;
  }
  return out;
}

function toHex(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += HEXCH[bytes[i]];
  return s;
}

/* `hex` must already be validated as 2n lower-case hex characters. */
function fromHex(hex) {
  const n = hex.length >> 1;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = parseInt(hex.substr(2 * i, 2), 16);
  return out;
}

function isHex(v, n) {
  return typeof v === 'string' && v.length === n && /^[0-9a-f]+$/.test(v);
}

function leToBig(bytes) {
  let hex = '';
  for (let i = bytes.length - 1; i >= 0; i--) hex += HEXCH[bytes[i]];
  return hex === '' ? 0n : BigInt('0x' + hex);
}

/* v in [0, 2^256). */
function bigToLE32(v) {
  const hex = v.toString(16).padStart(64, '0');
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[31 - i] = parseInt(hex.substr(2 * i, 2), 16);
  return out;
}

function concat(parts) {
  let n = 0;
  for (const p of parts) n += p.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/* ============================================================== Keccak-256 */
/* Original Keccak (not SHA-3): Keccak-f[1600], rate 136 bytes, capacity 512 bits,
   multi-rate padding that starts with 0x01 and ends with a 0x80 on the last rate
   byte. The lane order, rotation offsets and round constants are derived from
   their definitions on first use rather than typed in. */

const KECCAK_PAD = 0x01;
const RATE = 136;

let KT = null; /* { rcLo, rcHi, rot, pi } */
const lo = new Uint32Array(25);
const hi = new Uint32Array(25);
const bl = new Uint32Array(25);
const bh = new Uint32Array(25);
const cl = new Uint32Array(5);
const ch = new Uint32Array(5);

function keccakTables() {
  if (KT) return KT;
  const rcLo = new Uint32Array(24);
  const rcHi = new Uint32Array(24);
  /* The round-constant LFSR, x^8 + x^6 + x^5 + x^4 + 1: bit t of the stream is
     rc(t); round ir sets lane bit 2^j - 1 for every j in 0..6 with rc(j + 7ir). */
  const stream = [];
  let r = 1;
  for (let t = 0; t < 7 * 24; t++) {
    stream.push(r & 1);
    r <<= 1;
    if (r & 0x100) r ^= 0x171;
  }
  for (let ir = 0; ir < 24; ir++) {
    for (let j = 0; j < 7; j++) {
      if (!stream[j + 7 * ir]) continue;
      const bit = (1 << j) - 1;
      if (bit < 32) rcLo[ir] = (rcLo[ir] | (1 << bit)) >>> 0;
      else rcHi[ir] = (rcHi[ir] | (1 << (bit - 32))) >>> 0;
    }
  }
  /* Rotation offsets along the (x,y) -> (y, 2x+3y) walk from (1,0); lane = x + 5y. */
  const rot = new Uint8Array(25);
  let x = 1;
  let y = 0;
  for (let t = 0; t < 24; t++) {
    rot[x + 5 * y] = (((t + 1) * (t + 2)) / 2) % 64;
    const nx = y;
    const ny = (2 * x + 3 * y) % 5;
    x = nx;
    y = ny;
  }
  /* pi: lane (x, y) moves to (y, 2x+3y). */
  const pi = new Uint8Array(25);
  for (let yy = 0; yy < 5; yy++) {
    for (let xx = 0; xx < 5; xx++) pi[xx + 5 * yy] = yy + 5 * ((2 * xx + 3 * yy) % 5);
  }
  KT = { rcLo, rcHi, rot, pi };
  return KT;
}

function keccakF() {
  const { rcLo, rcHi, rot, pi } = keccakTables();
  for (let round = 0; round < 24; round++) {
    /* theta */
    for (let x = 0; x < 5; x++) {
      cl[x] = lo[x] ^ lo[x + 5] ^ lo[x + 10] ^ lo[x + 15] ^ lo[x + 20];
      ch[x] = hi[x] ^ hi[x + 5] ^ hi[x + 10] ^ hi[x + 15] ^ hi[x + 20];
    }
    for (let x = 0; x < 5; x++) {
      const x1 = (x + 1) % 5;
      const x4 = (x + 4) % 5;
      const dl = cl[x4] ^ ((cl[x1] << 1) | (ch[x1] >>> 31));
      const dh = ch[x4] ^ ((ch[x1] << 1) | (cl[x1] >>> 31));
      for (let y = 0; y < 25; y += 5) {
        lo[x + y] ^= dl;
        hi[x + y] ^= dh;
      }
    }
    /* rho and pi */
    for (let i = 0; i < 25; i++) {
      const n = rot[i];
      const l = lo[i];
      const h = hi[i];
      let nl;
      let nh;
      if (n === 0) {
        nl = l;
        nh = h;
      } else if (n < 32) {
        nh = (h << n) | (l >>> (32 - n));
        nl = (l << n) | (h >>> (32 - n));
      } else if (n === 32) {
        nl = h;
        nh = l;
      } else {
        const m = n - 32;
        nh = (l << m) | (h >>> (32 - m));
        nl = (h << m) | (l >>> (32 - m));
      }
      bl[pi[i]] = nl;
      bh[pi[i]] = nh;
    }
    /* chi */
    for (let y = 0; y < 25; y += 5) {
      for (let x = 0; x < 5; x++) {
        const a = y + x;
        const b = y + ((x + 1) % 5);
        const c = y + ((x + 2) % 5);
        lo[a] = bl[a] ^ (~bl[b] & bl[c]);
        hi[a] = bh[a] ^ (~bh[b] & bh[c]);
      }
    }
    /* iota */
    lo[0] ^= rcLo[round];
    hi[0] ^= rcHi[round];
  }
}

function keccak256(bytes) {
  try {
    const msg = asBytes(bytes);
    if (msg === null) return null;
    lo.fill(0);
    hi.fill(0);
    const n = msg.length;
    /* Padded message: n bytes, KECCAK_PAD, zeros, 0x80 on the final rate byte. */
    const total = (Math.floor(n / RATE) + 1) * RATE;
    const buf = new Uint8Array(total);
    buf.set(msg, 0);
    buf[n] ^= KECCAK_PAD;
    buf[total - 1] ^= 0x80;
    for (let off = 0; off < total; off += RATE) {
      for (let k = 0; k < RATE / 8; k++) {
        const o = off + 8 * k;
        lo[k] ^= (buf[o] | (buf[o + 1] << 8) | (buf[o + 2] << 16) | (buf[o + 3] << 24)) >>> 0;
        hi[k] ^= (buf[o + 4] | (buf[o + 5] << 8) | (buf[o + 6] << 16) | (buf[o + 7] << 24)) >>> 0;
      }
      keccakF();
    }
    const out = new Uint8Array(32);
    for (let k = 0; k < 4; k++) {
      for (let j = 0; j < 4; j++) {
        out[8 * k + j] = (lo[k] >>> (8 * j)) & 0xff;
        out[8 * k + 4 + j] = (hi[k] >>> (8 * j)) & 0xff;
      }
    }
    return out;
  } catch (e) {
    return null;
  }
}

/* ===================================================================== varint */

function varint(n) {
  try {
    if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) return null;
    const out = [];
    while (n >= 128) {
      out.push((n % 128) + 128);
      n = Math.floor(n / 128);
    }
    out.push(n);
    return out;
  } catch (e) {
    return null;
  }
}

/* ============================================================ field, p = 2^255-19 */

function fmul(a, b) {
  return (a * b) % P;
}
function fsq(a) {
  return (a * a) % P;
}
function fadd(a, b) {
  const r = a + b;
  return r >= P ? r - P : r;
}
function fsub(a, b) {
  const r = a - b;
  return r < 0n ? r + P : r;
}

function fsqK(a, k) {
  for (let i = 0; i < k; i++) a = (a * a) % P;
  return a;
}

/* z^(2^250 - 1), by the doubling identities x(2n) = x(n)^(2^n)·x(n) and
   x(m+n) = x(m)^(2^n)·x(n), where x(n) = z^(2^n - 1). */
function pow250m1(z) {
  const x2 = fmul(fsq(z), z);
  const x4 = fmul(fsqK(x2, 2), x2);
  const x5 = fmul(fsq(x4), z);
  const x10 = fmul(fsqK(x5, 5), x5);
  const x20 = fmul(fsqK(x10, 10), x10);
  const x40 = fmul(fsqK(x20, 20), x20);
  const x50 = fmul(fsqK(x40, 10), x10);
  const x100 = fmul(fsqK(x50, 50), x50);
  const x200 = fmul(fsqK(x100, 100), x100);
  return fmul(fsqK(x200, 50), x50);
}

/* z^(p-2) = z^(2^255 - 21) = (z^(2^250 - 1))^32 · z^11. */
function finv(z) {
  const z2 = fsq(z);
  const z8 = fsqK(z2, 2);
  const z11 = fmul(fmul(z8, z2), z);
  return fmul(fsqK(pow250m1(z), 5), z11);
}

/* z^((p-5)/8) = z^(2^252 - 3) = (z^(2^250 - 1))^4 · z. */
function fpow22523(z) {
  return fmul(fsqK(pow250m1(z), 2), z);
}

function modPow(base, exp, mod) {
  let r = 1n;
  base %= mod;
  while (exp > 0n) {
    if (exp & 1n) r = (r * base) % mod;
    base = (base * base) % mod;
    exp >>= 1n;
  }
  return r;
}

/* ================================================================ the curve */

class Pt {
  constructor(X, Y, Z, T) {
    this.X = X;
    this.Y = Y;
    this.Z = Z;
    this.T = T;
  }
}

let CURVE = null; /* { d, d2, sqrtM1, identity, G } */

function curve() {
  if (CURVE) return CURVE;
  /* d = -121665 / 121666 mod p, and sqrt(-1) = 2^((p-1)/4). CURVE is assigned
     BEFORE G is recovered because recoverX reads d and sqrt(-1) from it. */
  const d = fmul(P - 121665n, finv(121666n));
  CURVE = {
    d,
    d2: fadd(d, d),
    sqrtM1: modPow(2n, (P - 1n) / 4n, P),
    identity: new Pt(0n, 1n, 1n, 0n),
    G: null,
  };
  /* G has y = 4/5 and an even x: the point whose compressed form is 58 66 66 ... */
  const y = fmul(4n, finv(5n));
  const x = recoverX(y, 0n);
  CURVE.G = new Pt(x, y, 1n, fmul(x, y));
  return CURVE;
}

/* The x with -x² + y² = 1 + d·x²·y² and x's low bit == sign, or null. Callers run
   curve() first. */
function recoverX(y, sign) {
  const { d, sqrtM1 } = CURVE;
  const y2 = fsq(y);
  const u = fsub(y2, 1n);
  const v = fadd(fmul(d, y2), 1n);
  const v3 = fmul(fsq(v), v);
  const v7 = fmul(fsq(v3), v);
  let x = fmul(fmul(u, v3), fpow22523(fmul(u, v7)));
  const vx2 = fmul(v, fsq(x));
  if (vx2 !== u) {
    if (vx2 !== fsub(0n, u)) return null; /* no square root: off the curve */
    x = fmul(x, sqrtM1);
  }
  if (x === 0n && sign === 1n) return null;
  if ((x & 1n) !== sign) x = P - x;
  return x;
}

function ptAdd(p, q) {
  /* Unified extended-coordinate addition for a = -1 (complete: it is also the
     doubling, and it handles the identity). 9 field multiplications. */
  const A = fmul(fsub(p.Y, p.X), fsub(q.Y, q.X));
  const B = fmul(fadd(p.Y, p.X), fadd(q.Y, q.X));
  const C = fmul(fmul(p.T, q.T), CURVE.d2);
  const zz = fmul(p.Z, q.Z);
  const D = fadd(zz, zz);
  const E = fsub(B, A);
  const F = fsub(D, C);
  const G = fadd(D, C);
  const H = fadd(B, A);
  return new Pt(fmul(E, F), fmul(G, H), fmul(F, G), fmul(E, H));
}

/* Doubling for a = -1. `withT === false` skips T (only a following doubling reads
   none of it; an addition needs it). */
function ptDbl(p, withT) {
  const A = fsq(p.X);
  const B = fsq(p.Y);
  const zz = fsq(p.Z);
  const C = fadd(zz, zz);
  const xy = fadd(p.X, p.Y);
  const E = fsub(fsub(fsq(xy), A), B);
  const G = fsub(B, A); /* D + B with D = -A */
  const F = fsub(G, C);
  const H = fsub(0n, fadd(A, B)); /* D - B */
  return new Pt(fmul(E, F), fmul(G, H), fmul(F, G), withT === false ? 0n : fmul(E, H));
}

function isPt(p) {
  return p instanceof Pt;
}

/* 4-bit fixed-window multiply of any point by a non-negative BigInt. */
function mulWindowed(k, pt) {
  curve();
  if (k === 0n) return CURVE.identity;
  const tbl = new Array(16);
  tbl[1] = pt;
  tbl[2] = ptDbl(pt, true);
  for (let j = 3; j < 16; j++) tbl[j] = ptAdd(tbl[j - 1], pt);
  const hex = k.toString(16);
  let q = null;
  for (let i = 0; i < hex.length; i++) {
    const nib = parseInt(hex[i], 16);
    if (q !== null) {
      q = ptDbl(q, false);
      q = ptDbl(q, false);
      q = ptDbl(q, false);
      q = ptDbl(q, true);
    }
    if (nib !== 0) q = q === null ? tbl[nib] : ptAdd(q, tbl[nib]);
  }
  return q === null ? CURVE.identity : q;
}

function scalarMult(k, pt) {
  try {
    if (typeof k !== 'bigint' || k < 0n || !isPt(pt)) return null;
    return mulWindowed(k, pt);
  } catch (e) {
    return null;
  }
}

/* Fixed-base table: ROWS[i][j] = j·16^i·G for j in 1..15, i in 0..63. Built on the
   first scalarMultBase call. */
let ROWS = null;
function baseRows() {
  if (ROWS) return ROWS;
  curve();
  const rows = [];
  let base = CURVE.G;
  for (let i = 0; i < 64; i++) {
    const row = new Array(16);
    row[1] = base;
    row[2] = ptDbl(base, true);
    for (let j = 3; j < 16; j++) row[j] = ptAdd(row[j - 1], base);
    rows.push(row);
    if (i < 63) base = ptAdd(row[15], base); /* 16·base */
  }
  ROWS = rows;
  return ROWS;
}

function mulBase(k) {
  k %= L; /* G has order l */
  const rows = baseRows();
  let q = CURVE.identity;
  const hex = k.toString(16);
  const n = hex.length;
  for (let i = 0; i < n; i++) {
    const nib = parseInt(hex[n - 1 - i], 16);
    if (nib !== 0) q = ptAdd(q, rows[i][nib]);
  }
  return q;
}

function scalarMultBase(k) {
  try {
    if (typeof k !== 'bigint' || k < 0n) return null;
    return mulBase(k);
  } catch (e) {
    return null;
  }
}

/* ============================================================ point encoding */

function decodePoint(bytes32) {
  try {
    const b = asBytes(bytes32);
    if (b === null || b.length !== 32) return null;
    const sign = BigInt(b[31] >> 7);
    const y = leToBig(b) & MASK255;
    if (y >= P) return null;
    curve();
    const x = recoverX(y, sign);
    if (x === null) return null;
    return new Pt(x, y, 1n, fmul(x, y));
  } catch (e) {
    return null;
  }
}

function encodePoint(pt) {
  try {
    if (!isPt(pt)) return null;
    const zi = finv(pt.Z);
    const x = fmul(pt.X, zi);
    const y = fmul(pt.Y, zi);
    const out = bigToLE32(y);
    if (x & 1n) out[31] |= 0x80;
    return out;
  } catch (e) {
    return null;
  }
}

function scalarFromBytesLE(bytes32) {
  try {
    const b = asBytes(bytes32);
    if (b === null || b.length !== 32) return null;
    return leToBig(b) % L;
  } catch (e) {
    return null;
  }
}

/* =========================================================== derivation chain */

/* The 8 ASCII bytes "view_tag", no NUL. */
const VIEW_TAG_PREFIX = Uint8Array.from([118, 105, 101, 119, 95, 116, 97, 103]);

/* D = 8·(a·R), compressed. `a` is a BigInt scalar, R a Pt. */
function deriveD(R, a) {
  let q = mulWindowed(a, R);
  q = ptDbl(q, true);
  q = ptDbl(q, true);
  q = ptDbl(q, true);
  return encodePoint(q);
}

function derivation(txPub32, viewKey32) {
  try {
    const a = scalarFromBytesLE(viewKey32);
    if (a === null) return null;
    const R = decodePoint(txPub32);
    if (R === null) return null;
    return deriveD(R, a);
  } catch (e) {
    return null;
  }
}

function viewTagOf(D32, i) {
  try {
    const D = asBytes(D32);
    if (D === null || D.length !== 32) return null;
    const vi = varint(i);
    if (vi === null) return null;
    const h = keccak256(concat([VIEW_TAG_PREFIX, D, Uint8Array.from(vi)]));
    return h === null ? null : h[0];
  } catch (e) {
    return null;
  }
}

/* P' = Hs(D ‖ varint(i))·G + B, B already a Pt. */
function derivedKeyPt(D, i, Bpt) {
  const vi = varint(i);
  if (vi === null) return null;
  const h = keccak256(concat([D, Uint8Array.from(vi)]));
  if (h === null) return null;
  const s = leToBig(h) % L;
  return encodePoint(ptAdd(mulBase(s), Bpt));
}

function derivedKey(D32, i, spend32) {
  try {
    const D = asBytes(D32);
    if (D === null || D.length !== 32) return null;
    const B = decodePoint(spend32);
    if (B === null) return null;
    return derivedKeyPt(D, i, B);
  } catch (e) {
    return null;
  }
}

/* The SENDER side, for fixtures: addr = { spend, view } (Uint8Array 32 each). */
function forwardOutput(addr, txSecret32, i) {
  try {
    if (addr === null || typeof addr !== 'object') return null;
    const r = scalarFromBytesLE(txSecret32);
    if (r === null) return null;
    const A = decodePoint(addr.view);
    const B = decodePoint(addr.spend);
    if (A === null || B === null) return null;
    const txPub = encodePoint(mulBase(r));
    const D = deriveD(A, r); /* D = 8·(r·A) */
    if (txPub === null || D === null) return null;
    const key = derivedKeyPt(D, i, B);
    const viewTag = viewTagOf(D, i);
    if (key === null || viewTag === null) return null;
    return { txPub, key, viewTag };
  } catch (e) {
    return null;
  }
}

/* ====================================================== address (base58, Monero) */

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const B58_INDEX = new Int8Array(128).fill(-1);
for (let i = 0; i < B58.length; i++) B58_INDEX[B58.charCodeAt(i)] = i;
/* Encoded length of a block -> bytes it carries. */
const B58_BYTES = { 0: 0, 2: 1, 3: 2, 5: 3, 6: 4, 7: 5, 9: 6, 10: 7, 11: 8 };

function b58DecodeBlock(str, start, len, out, outOff) {
  const size = B58_BYTES[len];
  if (size === undefined) return false;
  let v = 0n;
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(start + i);
    const dgt = c < 128 ? B58_INDEX[c] : -1;
    if (dgt < 0) return false;
    v = v * 58n + BigInt(dgt);
  }
  if (v >= 1n << BigInt(8 * size)) return false; /* does not fit its byte count */
  for (let i = size - 1; i >= 0; i--) {
    out[outOff + i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return true;
}

function b58Decode(str) {
  const n = str.length;
  const fullBlocks = Math.floor(n / 11);
  const rem = n % 11;
  const remBytes = rem === 0 ? 0 : B58_BYTES[rem];
  if (remBytes === undefined) return null;
  const out = new Uint8Array(fullBlocks * 8 + remBytes);
  for (let b = 0; b < fullBlocks; b++) {
    if (!b58DecodeBlock(str, b * 11, 11, out, b * 8)) return null;
  }
  if (rem !== 0 && !b58DecodeBlock(str, fullBlocks * 11, rem, out, fullBlocks * 8)) return null;
  return out;
}

function decodeAddress(str) {
  try {
    if (typeof str !== 'string' || str.length !== 95) return null;
    const raw = b58Decode(str);
    if (raw === null || raw.length !== 69) return null;
    if (raw[0] !== 18) return null; /* standard only: 42 subaddress and 19 integrated are refused */
    const sum = keccak256(raw.subarray(0, 65));
    if (sum === null) return null;
    for (let i = 0; i < 4; i++) if (sum[i] !== raw[65 + i]) return null;
    return { net: raw[0], spend: raw.slice(1, 33), view: raw.slice(33, 65) };
  } catch (e) {
    return null;
  }
}

/* ============================================================== tx_extra */

function parseExtra(bytes) {
  try {
    const b = asBytes(bytes);
    if (b === null) return null;
    const n = b.length;
    const tags = [];
    let txPub = null;
    let nonce = null;
    let mm = 0;
    let additional = null;
    let i = 0;
    while (i < n) {
      const tag = b[i++];
      if (tag === 0x00) {
        tags.push(0);
      } else if (tag === 0x01) {
        if (i + 32 > n) return null;
        if (txPub === null) txPub = b.slice(i, i + 32);
        i += 32;
        tags.push(1);
      } else if (tag === 0x02 || tag === 0x03) {
        if (i >= n) return null;
        const len = b[i++];
        if (len >= 0x80 || i + len > n) return null;
        if (tag === 0x02) {
          if (nonce === null) nonce = len;
        } else {
          mm++;
        }
        i += len;
        tags.push(tag);
      } else if (tag === 0x04) {
        if (i >= n) return null;
        const cnt = b[i++];
        if (cnt >= 0x80 || i + 32 * cnt > n) return null;
        if (additional === null) {
          additional = [];
          for (let k = 0; k < cnt; k++) additional.push(b.slice(i + 32 * k, i + 32 * k + 32));
        }
        i += 32 * cnt;
        tags.push(4);
      } else {
        return null;
      }
    }
    return { tags, txPub, nonce, mm, additional: additional === null ? [] : additional };
  } catch (e) {
    return null;
  }
}

function isP2PoolShape(minerTx) {
  try {
    if (minerTx === null || typeof minerTx !== 'object') return false;
    if (!Array.isArray(minerTx.vout) || minerTx.vout.length <= 1) return false;
    const ext = parseExtra(minerTx.extra);
    return ext !== null && ext.tags.join('.') === '1.2.3';
  } catch (e) {
    return false;
  }
}

/* ============================================================= the registry */

const ID_RE = /^[a-z][A-Za-z0-9]{0,31}$/;

function isWindowInt(v) {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

/* The `from`/`until` of one object (a wallet), or a reason string when malformed. */
function windowProblem(o) {
  const hasFrom = o.from !== undefined;
  const hasUntil = o.until !== undefined;
  if (hasFrom && !isWindowInt(o.from)) return 'bad from';
  if (hasUntil && !isWindowInt(o.until)) return 'bad until';
  if (hasFrom && hasUntil && o.from >= o.until) return 'from not before until';
  return null;
}

function entryProblem(e, seen) {
  if (e === null || typeof e !== 'object' || Array.isArray(e)) return 'not an object';
  if (typeof e.id !== 'string' || !ID_RE.test(e.id)) return 'bad id';
  if (e.id === 'p2pool') return 'reserved id';
  if (seen.has(e.id)) return 'duplicate id';
  seen.add(e.id);
  if (!Array.isArray(e.wallets) || e.wallets.length === 0) return 'no wallets';
  /* from/until belong on a wallet; on the entry they would be ignored silently. */
  if (e.from !== undefined || e.until !== undefined) return 'from/until on the entry, not a wallet';
  for (let w = 0; w < e.wallets.length; w++) {
    const wl = e.wallets[w];
    if (wl === null || typeof wl !== 'object') return 'wallet not an object';
    const addr = decodeAddress(wl.address);
    if (addr === null) return 'bad address';
    if (!isHex(wl.viewKey, 64)) return 'bad view key';
    const a = scalarFromBytesLE(fromHex(wl.viewKey));
    if (a === null || a === 0n) return 'bad view key';
    const A = encodePoint(scalarMultBase(a));
    if (A === null || !equalBytes(A, addr.view)) return 'mismatch';
    const wp = windowProblem(wl);
    if (wp !== null) return wp;
  }
  return null;
}

function checkRegistry(entries) {
  const valid = [];
  const dropped = [];
  try {
    if (!Array.isArray(entries)) return { valid, dropped };
    const seen = new Set();
    for (let k = 0; k < entries.length; k++) {
      const e = entries[k];
      let reason;
      try {
        reason = entryProblem(e, seen);
      } catch (err) {
        reason = 'unreadable';
      }
      if (reason === null) {
        valid.push(e);
      } else {
        let id = null;
        try {
          if (e !== null && typeof e === 'object' && typeof e.id === 'string') id = e.id;
        } catch (err) {
          id = null;
        }
        dropped.push({ id, reason });
      }
    }
    return { valid, dropped };
  } catch (e) {
    return { valid: [], dropped: [] };
  }
}

/* A string that changes whenever anything a proof reads from a registry changes,
   so a registry edited in place is never judged from a stale prepared copy. */
function registrySignature(registry) {
  let s = String(registry.length);
  for (let k = 0; k < registry.length; k++) {
    const e = registry[k];
    if (e === null || typeof e !== 'object') {
      s += '|x';
      continue;
    }
    s += '|' + String(e.id) + ',' + String(e.enabled) + ',' + String(e.coinbasePayouts) + ',' + String(e.from) + ',' + String(e.until);
    const ws = e.wallets;
    if (Array.isArray(ws)) {
      for (let w = 0; w < ws.length; w++) {
        const wl = ws[w];
        s +=
          wl !== null && typeof wl === 'object'
            ? ';' + String(wl.address) + ',' + String(wl.viewKey) + ',' + String(wl.from) + ',' + String(wl.until)
            : ';x';
      }
    } else {
      s += ';' + typeof ws;
    }
  }
  return s;
}

const PREPARED = new WeakMap(); /* registry array -> { sig, list } */

/* The enabled, gate-passing entries with each wallet's B and a decoded once. A
   wallet whose spend key is refused as a point is left out (it can prove nothing). */
function prepare(registry) {
  if (!Array.isArray(registry)) return [];
  let sig = null;
  try {
    sig = registrySignature(registry);
  } catch (e) {
    sig = null;
  }
  if (sig !== null) {
    const hit = PREPARED.get(registry);
    if (hit !== undefined && hit.sig === sig) return hit.list;
  }
  const list = [];
  const { valid } = checkRegistry(registry);
  for (const e of valid) {
    if (e.enabled !== true) continue; /* a disabled entry is gate-checked and names no block */
    const wallets = [];
    for (let w = 0; w < e.wallets.length; w++) {
      const wl = e.wallets[w];
      const addr = decodeAddress(wl.address);
      const B = addr === null ? null : decodePoint(addr.spend);
      const a = scalarFromBytesLE(fromHex(wl.viewKey));
      if (B === null || a === null) continue;
      wallets.push({ index: w, B, a, from: wl.from, until: wl.until });
    }
    list.push({ id: e.id, coinbasePayouts: e.coinbasePayouts === true, wallets });
  }
  if (sig !== null) PREPARED.set(registry, { sig, list });
  return list;
}

/* =========================================================== proveCoinbase */

function walletApplies(w, ts) {
  const hasFrom = w.from !== undefined;
  const hasUntil = w.until !== undefined;
  if (!hasFrom && !hasUntil) return true;
  if (typeof ts !== 'number' || !Number.isSafeInteger(ts)) return false;
  if (hasFrom && ts < w.from) return false;
  if (hasUntil && ts >= w.until) return false;
  return true;
}

function result(pool, evidence, wallet, outputIndex, viewTag, base) {
  return {
    pool,
    evidence,
    wallet,
    outputIndex,
    viewTag,
    tags: base.tags,
    nonce: base.nonce,
    mm: base.mm,
    outputs: base.outputs,
  };
}

/* minerTx = JSON.parse(get_block.json).miner_tx: { vout: [...], extra: [bytes] }. */
function proveCoinbase(minerTx, timestampS, registry) {
  try {
    if (minerTx === null || typeof minerTx !== 'object') return null;
    const vout = minerTx.vout;
    if (!Array.isArray(vout) || vout.length === 0 || vout.length > MAX_VOUT_READ) return null;
    const outs = new Array(vout.length);
    for (let i = 0; i < vout.length; i++) {
      const o = vout[i];
      const t = o !== null && typeof o === 'object' ? o.target : null;
      if (t === null || typeof t !== 'object') return null;
      if (t.tagged_key !== undefined) {
        const tk = t.tagged_key;
        if (tk === null || typeof tk !== 'object' || !isHex(tk.key, 64) || !isHex(tk.view_tag, 2)) return null;
        outs[i] = { key: tk.key, tag: tk.view_tag };
      } else {
        if (!isHex(t.key, 64)) return null;
        outs[i] = { key: t.key, tag: null };
      }
    }
    const ext = parseExtra(minerTx.extra);
    if (ext === null) return null;
    const n = outs.length;
    const tags = ext.tags.join('.');
    const base = { tags, nonce: ext.nonce, mm: ext.mm, outputs: n };

    /* P2Pool-shaped: inferred from the form, not proven, and never derived. */
    if (n > 1 && tags === '1.2.3') return result('p2pool', 'shape', null, null, null, base);
    if (n > MAX_PAYOUT_OUTPUTS) return null;

    const none = () => result(null, null, null, null, null, base);
    if (ext.txPub === null) return none();
    const R = decodePoint(ext.txPub);
    if (R === null) return none();

    const list = prepare(registry);
    for (const entry of list) {
      if (!(n === 1 || entry.coinbasePayouts)) continue; /* the authorship rule */
      for (const wl of entry.wallets) {
        if (!walletApplies(wl, timestampS)) continue;
        const D = deriveD(R, wl.a);
        if (D === null) continue;
        for (let i = 0; i < n; i++) {
          const out = outs[i];
          if (out.tag !== null) {
            const vt = viewTagOf(D, i);
            if (vt === null || HEXCH[vt] !== out.tag) continue;
          }
          const key = derivedKeyPt(D, i, wl.B);
          if (key !== null && toHex(key) === out.key) {
            return result(entry.id, 'viewkey', wl.index, i, out.tag, base);
          }
        }
      }
    }
    return none();
  } catch (e) {
    return null;
  }
}

module.exports = {
  keccak256,
  varint,
  decodePoint,
  encodePoint,
  scalarFromBytesLE,
  scalarMultBase,
  scalarMult,
  derivation,
  viewTagOf,
  derivedKey,
  forwardOutput,
  decodeAddress,
  parseExtra,
  isP2PoolShape,
  checkRegistry,
  proveCoinbase,
  P,
  L,
  MAX_PAYOUT_OUTPUTS,
};
