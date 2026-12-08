// mempool/live-detail.ts — React fetch hooks for REAL tx / block / decoy detail.
//
// The pure mappers + view-model types live in detail-map.ts (React-free, so the
// tx-detail mapper is unit-testable under plain node). This module adds the
// fetch + state machinery: each hook owns loading/error state and recomputes the
// view (and thus confOf-based confirmations) on every render, so the count stays
// live as the chain tip advances without refetching.

import * as React from "react";
import { getJSON } from "@/data/http";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";
import { confOf, chainTip } from "@/mempool/conf";
import { assertNever, type FeedPhase } from "@/data/feed-status";
import type { MoneroLive } from "@/data/types";
import {
  mapTxDetail,
  mapBlockDetail,
  mapDecoys,
  txBlockHeight,
  type ApiTxDetail,
  type ApiBlockDetail,
  type ApiDecoys,
  type RealTxView,
  type RealBlockView,
  type DecoyInputView,
} from "@/mempool/detail-map";

// Re-export the view types so existing imports (`from "@/mempool/live-detail"`) keep working.
export type { RealTxView, RealBlockView, DecoyInputView, DecoyRingMember } from "@/mempool/detail-map";

export interface TxDetailResult {
  status: "loading" | "ready" | "error";
  tx: RealTxView | null;
}

/**
 * FeedPhase equivalent for the one-shot /api/xmr/tx and /api/xmr/block fetches
 * this module runs (useLiveTx / useLiveBlock, both typed on this same
 * "loading"|"ready"|"error" union — see TxDetailResult["status"]).
 *
 * Deliberately NO "stale" arm. FeedStatus's "stale" means "last poll
 * succeeded, this one didn't" — a reading only a POLLED FeedKey can offer,
 * because it has a last-good value and a failure streak to threshold against.
 * A txid/height fetch here runs ONCE and then stops forever once
 * confirmed/found; there is no cadence and no streak, so there is no
 * last-good to fall back to. It is either never-resolved (error) or exactly
 * as fresh as its one successful fetch (ready → live). Inventing "stale"
 * would be synthesising a state this data flow cannot actually be in — the
 * thing this repo bans. `assertNever` makes a future fourth status a compile
 * error here, not a silently-stale badge.
 */
export function detailPhase(s: TxDetailResult["status"]): FeedPhase {
  switch (s) {
    case "loading": return "loading";
    case "ready":   return "live";
    case "error":   return "error";
    default:        return assertNever(s, "detailPhase", "loading");
  }
}

const TXID_RE = /^[0-9a-f]{64}$/i;
const PENDING_POLL_MS = 15_000;
const MAX_POLL_BACKOFF_MS = 45_000;
const MAX_CONFIRMED_CACHE = 32;

interface TxRawState {
  raw: ApiTxDetail | null;
  status: "loading" | "ready" | "error";
}

interface SharedTxEntry {
  state: TxRawState;
  inFlight: boolean;
  misses: number;
  lastTip: number;
  timer: ReturnType<typeof setTimeout> | null;
  offVis: (() => void) | null;
  subs: Set<(s: TxRawState) => void>;
}

const txStore = new Map<string, SharedTxEntry>();
const LOADING: TxRawState = { raw: null, status: "loading" };
const ERROR: TxRawState = { raw: null, status: "error" };
const isPending = (s: TxRawState) => s.status !== "ready" || s.raw?.confirmed !== true;
const stopTimer = (e: SharedTxEntry) => { if (e.timer !== null) { clearTimeout(e.timer); e.timer = null; } };
const notify = (e: SharedTxEntry) => { for (const fn of e.subs) fn(e.state); };

function schedulePoll(key: string, e: SharedTxEntry): void {
  stopTimer(e);
  if (!e.subs.size || !isPending(e.state) || !isPageActive()) return;
  const delay = Math.min(MAX_POLL_BACKOFF_MS, PENDING_POLL_MS * Math.pow(1.5, Math.min(e.misses, 3)));
  e.timer = setTimeout(() => { e.timer = null; fetchSharedTx(key, false); }, delay);
}

function fetchSharedTx(key: string, initial: boolean): void {
  const e = txStore.get(key);
  if (!e || e.inFlight) return;
  e.inFlight = true;
  const onFail = () => {
    e.inFlight = false;
    e.misses++;
    if (initial && !e.state.raw) { e.state = ERROR; notify(e); }
    else schedulePoll(key, e);
  };
  getJSON<ApiTxDetail>(`/api/xmr/tx/${key}`).then((r) => {
    if (r?.txid) {
      e.inFlight = false;
      e.misses = 0;
      e.state = { raw: r, status: "ready" };
      notify(e);
      if (isPending(e.state)) schedulePoll(key, e); else stopTimer(e);
    } else onFail();
  }).catch(onFail);
}

function useTxRaw(txid: string, data: MoneroLive): TxRawState {
  const key = txid.trim().toLowerCase();
  const valid = TXID_RE.test(key);
  const tip = chainTip(data);
  const [state, setState] = React.useState<TxRawState>(() =>
    valid ? (txStore.get(key)?.state ?? LOADING) : ERROR,
  );

  React.useEffect(() => {
    if (!valid) { setState(txid ? ERROR : LOADING); return; }
    let e = txStore.get(key);
    const isNew = !e;
    if (!e) {
      e = { state: LOADING, inFlight: false, misses: 0, lastTip: tip, timer: null, offVis: null, subs: new Set() };
      txStore.set(key, e);
      if (txStore.size > MAX_CONFIRMED_CACHE) {
        for (const [k, v] of txStore) {
          if (!v.subs.size) { stopTimer(v); v.offVis?.(); txStore.delete(k); if (txStore.size <= MAX_CONFIRMED_CACHE) break; }
        }
      }
    }
    const target = e;
    target.subs.add(setState);
    if (!target.offVis) {
      target.offVis = onPageActiveChange((active) => {
        if (!target.subs.size) return;
        if (active && isPending(target.state) && target.state.status !== "error") fetchSharedTx(key, false);
        else stopTimer(target);
      });
    }
    if (isNew || target.state.status === "error") {
      target.state = LOADING;
      setState(LOADING);
      fetchSharedTx(key, true);
    } else {
      setState(target.state);
      if (isPending(target.state)) schedulePoll(key, target);
    }
    return () => {
      target.subs.delete(setState);
      if (!target.subs.size) {
        stopTimer(target);
        target.offVis?.();
        target.offVis = null;
        if (isPending(target.state)) txStore.delete(key);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, valid]);

  React.useEffect(() => {
    const e = valid ? txStore.get(key) : undefined;
    if (!e || tip === e.lastTip) return;
    e.lastTip = tip;
    if (isPending(e.state) && e.state.status !== "error") fetchSharedTx(key, false);
  }, [key, valid, tip]);

  return state;
}

export function useLiveTx(txid: string, data: MoneroLive): TxDetailResult {
  const { raw, status } = useTxRaw(txid, data);
  // Recompute the view (and thus confirmations via confOf) every render so the count
  // stays live as the tip advances — no refetch once confirmed. The height is the REAL
  // one the node reports (txBlockHeight), so the panel matches the ribbon and a public
  // explorer; header "in block #H" and the count derive from that one height.
  const tx = raw ? mapTxDetail(raw, confOf(txBlockHeight(raw), data)) : null;
  return { status, tx };
}

export interface TrackedTxHeight {
  /** the REAL block height the node reports — null while pending, real once mined */
  blockHeight: number | null;
  inMempool: boolean;
  status: "loading" | "ready" | "error";
}

/**
 * Resolve (and keep live) the REAL block height a tracked tx landed in, via the shared
 * useTxRaw core: re-polled while pending, frozen once mined. Hoisted into
 * useMempoolTracking and written into tracking.blockHeight so the ribbon arrow and the
 * detail panel read ONE height — never the old hash-derived guess.
 */
export function useTrackedTxHeight(txid: string, data: MoneroLive): TrackedTxHeight {
  const { raw, status } = useTxRaw(txid, data);
  return {
    blockHeight: raw ? txBlockHeight(raw) : null,
    inMempool: raw ? (!raw.confirmed || raw.in_pool === true) : false,
    status,
  };
}

export interface BlockDetailResult {
  status: "loading" | "ready" | "error";
  block: RealBlockView | null;
}

export function useLiveBlock(height: number, data: MoneroLive): BlockDetailResult {
  const [raw, setRaw] = React.useState<ApiBlockDetail | null>(null);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");

  React.useEffect(() => {
    let alive = true;
    setRaw(null);
    if (!Number.isFinite(height) || height < 0) { setStatus("error"); return; }
    setStatus("loading");
    getJSON<ApiBlockDetail>(`/api/xmr/block/${height}`).then((r) => {
      if (!alive) return;
      if (r?.hash) { setRaw(r); setStatus("ready"); } else setStatus("error");
    });
    return () => { alive = false; };
  }, [height]);

  const known = raw ? data.blocks.find((b) => b.height === raw.height) : undefined;
  const enriched = raw && raw.block_weight_limit == null && raw.height === chainTip(data) && data.blockWeightLimit > 0
    ? { ...raw, block_weight_limit: data.blockWeightLimit }
    : raw;
  return { status, block: enriched ? mapBlockDetail(enriched, confOf(enriched.height, data), known?.reward ?? null) : null };
}

export interface DecoysResult {
  status: "idle" | "loading" | "ready" | "error";
  tipHeight: number | null;
  inputs: DecoyInputView[] | null;
}

const emptyDecoys = (status: DecoysResult["status"]): DecoysResult => ({ status, tipHeight: null, inputs: null });

export function useLiveDecoys(txid: string, enabled: boolean): DecoysResult {
  const [state, setState] = React.useState<DecoysResult>(() => emptyDecoys("idle"));

  React.useEffect(() => {
    if (!enabled) return;
    if (!TXID_RE.test(txid)) { setState(emptyDecoys("error")); return; }
    let alive = true;
    setState(emptyDecoys("loading"));
    getJSON<ApiDecoys>(`/api/xmr/decoys/${txid}`).then((r) => {
      if (!alive) return;
      setState(
        r && Array.isArray(r.inputs)
          ? { status: "ready", tipHeight: r.tip_height ?? null, inputs: mapDecoys(r) }
          : emptyDecoys("error"),
      );
    });
    return () => { alive = false; };
  }, [txid, enabled]);

  return state;
}
