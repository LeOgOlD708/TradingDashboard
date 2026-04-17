import { useMemo } from 'react';
import type { OHLCV, SMCStructure, SMCAlgoResult, Direction } from '../types';
import { useOHLCV } from './useDataFetch';
import { symbolForAsset } from '../lib/utils';
import type { Asset } from '../types';

// ─── Pivot detection ──────────────────────────────────────────────────────

function isPivotHigh(candles: OHLCV[], i: number, len = 5): boolean {
  if (i < len || i >= candles.length - len) return false;
  const pivot = candles[i].high;
  for (let j = i - len; j <= i + len; j++) {
    if (j === i) continue;
    if (candles[j].high >= pivot) return false;
  }
  return true;
}

function isPivotLow(candles: OHLCV[], i: number, len = 5): boolean {
  if (i < len || i >= candles.length - len) return false;
  const pivot = candles[i].low;
  for (let j = i - len; j <= i + len; j++) {
    if (j === i) continue;
    if (candles[j].low <= pivot) return false;
  }
  return true;
}

// ─── EMA calculation ──────────────────────────────────────────────────────

function calcEMA(candles: OHLCV[], period: number): number | null {
  if (candles.length < period) return null;
  const k = 2 / (period + 1);
  let ema = candles[0].close;
  for (let i = 1; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
  }
  return ema;
}

// ─── BSL / SSL detection (equal highs/lows within 0.15%) ─────────────────

function findLiquidityLevels(candles: OHLCV[]): { bsl: number | null; ssl: number | null } {
  const recent = candles.slice(-50);
  const TOL = 0.0015;

  // Group highs by proximity
  let bslLevel: number | null = null;
  let bslCount = 0;

  for (let i = 0; i < recent.length; i++) {
    let count = 1;
    for (let j = i + 1; j < recent.length; j++) {
      if (Math.abs(recent[j].high - recent[i].high) / recent[i].high < TOL) {
        count++;
      }
    }
    if (count >= 2 && count > bslCount) {
      bslCount = count;
      bslLevel = recent[i].high;
    }
  }

  let sslLevel: number | null = null;
  let sslCount = 0;

  for (let i = 0; i < recent.length; i++) {
    let count = 1;
    for (let j = i + 1; j < recent.length; j++) {
      if (Math.abs(recent[j].low - recent[i].low) / recent[i].low < TOL) {
        count++;
      }
    }
    if (count >= 2 && count > sslCount) {
      sslCount = count;
      sslLevel = recent[i].low;
    }
  }

  return { bsl: bslLevel, ssl: sslLevel };
}

// ─── FVG detection ────────────────────────────────────────────────────────

function findFVG(candles: OHLCV[]) {
  // Look in last 30 candles for most recent FVG
  const start = Math.max(1, candles.length - 30);
  for (let i = candles.length - 2; i >= start; i--) {
    // Bullish FVG: gap between candle[i-1].high and candle[i+1].low
    if (i + 1 < candles.length && candles[i - 1].high < candles[i + 1].low) {
      return {
        high: candles[i + 1].low,
        low: candles[i - 1].high,
        type: 'bullish' as Direction,
      };
    }
    // Bearish FVG: gap between candle[i-1].low and candle[i+1].high
    if (i + 1 < candles.length && candles[i - 1].low > candles[i + 1].high) {
      return {
        high: candles[i - 1].low,
        low: candles[i + 1].high,
        type: 'bearish' as Direction,
      };
    }
  }
  return null;
}

// ─── Main SMC analysis ────────────────────────────────────────────────────

function analyzeSMC(candles: OHLCV[], tf: string): SMCStructure {
  if (candles.length < 20) {
    return {
      trend: 'ranging',
      lastBOS: null,
      lastCHoCH: null,
      supplyOB: null,
      demandOB: null,
      bsl: null,
      ssl: null,
      fvg: null,
      lastSwingHigh: null,
      lastSwingLow: null,
      ema200: null,
    };
  }

  const lookback = Math.min(5, Math.floor(candles.length / 10));

  // Collect pivots
  const pivotHighs: { i: number; value: number }[] = [];
  const pivotLows: { i: number; value: number }[] = [];

  for (let i = 0; i < candles.length; i++) {
    if (isPivotHigh(candles, i, lookback)) {
      pivotHighs.push({ i, value: candles[i].high });
    }
    if (isPivotLow(candles, i, lookback)) {
      pivotLows.push({ i, value: candles[i].low });
    }
  }

  // Last 3 swing highs and lows
  const recentHighs = pivotHighs.slice(-3);
  const recentLows = pivotLows.slice(-3);

  // Determine trend
  let trend: 'bullish' | 'bearish' | 'ranging' = 'ranging';
  if (recentHighs.length >= 2 && recentLows.length >= 2) {
    const hhSequence =
      recentHighs[recentHighs.length - 1].value > recentHighs[recentHighs.length - 2].value;
    const hlSequence =
      recentLows[recentLows.length - 1].value > recentLows[recentLows.length - 2].value;
    const lhSequence =
      recentHighs[recentHighs.length - 1].value < recentHighs[recentHighs.length - 2].value;
    const llSequence =
      recentLows[recentLows.length - 1].value < recentLows[recentLows.length - 2].value;

    if (hhSequence && hlSequence) trend = 'bullish';
    else if (lhSequence && llSequence) trend = 'bearish';
  }

  // BOS / CHoCH detection
  const lastSwingHigh =
    pivotHighs.length > 0 ? pivotHighs[pivotHighs.length - 1] : null;
  const lastSwingLow =
    pivotLows.length > 0 ? pivotLows[pivotLows.length - 1] : null;

  let lastBOS = null;
  let lastCHoCH = null;

  // Check recent candles for BOS (closed above/below swing high/low)
  for (let i = candles.length - 1; i >= Math.max(0, candles.length - 20); i--) {
    const c = candles[i];
    if (lastSwingHigh && c.close > lastSwingHigh.value && i > lastSwingHigh.i) {
      const bosType: Direction = 'bullish';
      if (trend === 'bearish') {
        lastCHoCH = { type: bosType, level: lastSwingHigh.value, tf };
      } else {
        lastBOS = { type: bosType, level: lastSwingHigh.value, tf };
      }
      break;
    }
    if (lastSwingLow && c.close < lastSwingLow.value && i > lastSwingLow.i) {
      const bosType: Direction = 'bearish';
      if (trend === 'bullish') {
        lastCHoCH = { type: bosType, level: lastSwingLow.value, tf };
      } else {
        lastBOS = { type: bosType, level: lastSwingLow.value, tf };
      }
      break;
    }
  }

  // Order Block detection
  let supplyOB = null;
  let demandOB = null;

  // Bearish supply OB: last bullish candle before bearish BOS impulse
  // Bullish demand OB: last bearish candle before bullish BOS impulse
  for (let i = candles.length - 5; i >= Math.max(0, candles.length - 50); i--) {
    const c = candles[i];
    // Demand OB: bearish candle followed by strong bullish move
    if (!demandOB && c.close < c.open) {
      // Check if there's a strong up move after
      let maxUp = 0;
      for (let j = i + 1; j < Math.min(i + 8, candles.length); j++) {
        if (candles[j].close > c.high) {
          maxUp = candles[j].close - c.high;
        }
      }
      if (maxUp > (c.high - c.low) * 1.5) {
        demandOB = {
          high: c.high,
          low: c.low,
          strength: Math.min(5, Math.max(1, Math.round(maxUp / (c.high - c.low)))),
          source: 'algo' as const,
        };
      }
    }
    // Supply OB: bullish candle followed by strong bearish move
    if (!supplyOB && c.close > c.open) {
      let maxDown = 0;
      for (let j = i + 1; j < Math.min(i + 8, candles.length); j++) {
        if (candles[j].close < c.low) {
          maxDown = c.low - candles[j].close;
        }
      }
      if (maxDown > (c.high - c.low) * 1.5) {
        supplyOB = {
          high: c.high,
          low: c.low,
          strength: Math.min(5, Math.max(1, Math.round(maxDown / (c.high - c.low)))),
          source: 'algo' as const,
        };
      }
    }
    if (supplyOB && demandOB) break;
  }

  const { bsl, ssl } = findLiquidityLevels(candles);
  const fvg = findFVG(candles);
  const ema200 = calcEMA(candles, 200);

  const lastSwingHighVal =
    pivotHighs.length > 0 ? pivotHighs[pivotHighs.length - 1].value : null;
  const lastSwingLowVal =
    pivotLows.length > 0 ? pivotLows[pivotLows.length - 1].value : null;

  return {
    trend,
    lastBOS,
    lastCHoCH,
    supplyOB,
    demandOB,
    bsl,
    ssl,
    fvg,
    lastSwingHigh: lastSwingHighVal,
    lastSwingLow: lastSwingLowVal,
    ema200,
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────

export function useSMCAlgo(asset: Asset): SMCAlgoResult {
  const symbol = symbolForAsset(asset);

  const q1d = useOHLCV(symbol, '1d', 200);
  const q4h = useOHLCV(symbol, '4h', 200);
  const q1h = useOHLCV(symbol, '1h', 200);
  const q15m = useOHLCV(symbol, '15m', 200);

  const isLoading = q1d.isLoading || q4h.isLoading || q1h.isLoading || q15m.isLoading;
  const error =
    q1d.error?.message ??
    q4h.error?.message ??
    q1h.error?.message ??
    q15m.error?.message ??
    null;

  const result = useMemo<SMCAlgoResult>(() => {
    const empty: SMCStructure = {
      trend: 'ranging',
      lastBOS: null,
      lastCHoCH: null,
      supplyOB: null,
      demandOB: null,
      bsl: null,
      ssl: null,
      fvg: null,
      lastSwingHigh: null,
      lastSwingLow: null,
      ema200: null,
    };

    return {
      '1d': q1d.data?.candles ? analyzeSMC(q1d.data.candles, '1D') : empty,
      '4h': q4h.data?.candles ? analyzeSMC(q4h.data.candles, '4H') : empty,
      '1h': q1h.data?.candles ? analyzeSMC(q1h.data.candles, '1H') : empty,
      '15m': q15m.data?.candles ? analyzeSMC(q15m.data.candles, '15M') : empty,
      isLoading,
      error,
    };
  }, [q1d.data, q4h.data, q1h.data, q15m.data, isLoading, error]);

  return result;
}
