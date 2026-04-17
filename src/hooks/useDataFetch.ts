import { useQuery } from '@tanstack/react-query';
import type { CryptoData, MacroData, FearGreedData, ETFFlowsData, OHLCV } from '../types';

const BASE = '/api';

async function fetchJSON<T>(url: string): Promise<T> {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${url}`);
  return resp.json() as Promise<T>;
}

// ─── Crypto prices + derivatives ─────────────────────────────────────────

export function useCryptoData() {
  return useQuery<CryptoData>({
    queryKey: ['crypto'],
    queryFn: () => fetchJSON<CryptoData>(`${BASE}/crypto`),
    refetchInterval: 30_000,
    staleTime: 25_000,
    retry: 2,
  });
}

// ─── Macro data ───────────────────────────────────────────────────────────

export function useMacroData() {
  return useQuery<MacroData>({
    queryKey: ['macro'],
    queryFn: () => fetchJSON<MacroData>(`${BASE}/macro`),
    refetchInterval: 60 * 60 * 1000,
    staleTime: 55 * 60 * 1000,
    retry: 2,
  });
}

// ─── Fear & Greed ─────────────────────────────────────────────────────────

export function useFearGreed() {
  return useQuery<FearGreedData>({
    queryKey: ['fear-greed'],
    queryFn: () => fetchJSON<FearGreedData>(`${BASE}/fear-greed`),
    refetchInterval: 60 * 60 * 1000,
    staleTime: 55 * 60 * 1000,
    retry: 2,
  });
}

// ─── ETF Flows ────────────────────────────────────────────────────────────

export function useETFFlows() {
  return useQuery<ETFFlowsData>({
    queryKey: ['etf-flows'],
    queryFn: () => fetchJSON<ETFFlowsData>(`${BASE}/etf-flows`),
    refetchInterval: 60 * 60 * 1000,
    staleTime: 55 * 60 * 1000,
    retry: 2,
  });
}

// ─── OHLCV candles ────────────────────────────────────────────────────────

export interface OHLCVResponse {
  candles: OHLCV[];
  cached: boolean;
  cachedAt: number;
  stale?: boolean;
}

export function useOHLCV(symbol: string, interval: string, limit = 200, enabled = true) {
  return useQuery<OHLCVResponse>({
    queryKey: ['ohlcv', symbol, interval, limit],
    queryFn: () =>
      fetchJSON<OHLCVResponse>(
        `${BASE}/ohlcv?symbol=${symbol}&interval=${interval}&limit=${limit}`
      ),
    refetchInterval: interval === '15m' ? 30_000 : 60_000,
    staleTime: interval === '15m' ? 25_000 : 55_000,
    enabled,
    retry: 2,
  });
}
