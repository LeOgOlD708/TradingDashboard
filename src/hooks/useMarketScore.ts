import { useMemo } from 'react';
import type {
  CryptoData,
  MacroData,
  FearGreedData,
  ETFFlowsData,
  SMCAlgoResult,
  MarketScoreResult,
  ScoreComponents,
  Semaphore,
  Regime,
  Asset,
} from '../types';
import { clamp } from '../lib/utils';

// ─── Score computation ────────────────────────────────────────────────────

function computeLiquidityScore(
  macro: MacroData | undefined,
  fearGreed: FearGreedData | undefined
): number {
  let score = 0;
  if (macro) {
    if (macro.dxy) {
      if (macro.dxy.price < 100) score += 0.5;
      else if (macro.dxy.price > 106) score -= 0.5;
    }
    if (macro.fedFunds != null) {
      // Simplified: lower fed funds = more liquidity
      if (macro.fedFunds < 3) score += 0.5;
      else if (macro.fedFunds > 5) score -= 0.5;
    }
    if (macro.spread2y10y != null) {
      if (macro.spread2y10y >= 0) score += 0.5;
      else score -= 0.5;
    }
  }
  if (fearGreed) {
    // Contrarian: high greed = risk, high fear = opportunity
    if (fearGreed.value > 60) score += 0.5;
    else if (fearGreed.value < 30) score -= 0.5;
  }
  return clamp(score, -2, 2);
}

function computeTechScore(smc: SMCAlgoResult, price: number): number {
  let score = 0;

  const s1d = smc['1d'];
  const s4h = smc['4h'];

  if (s1d.trend === 'bullish') score += 1;
  else if (s1d.trend === 'bearish') score -= 1;

  if (s4h.trend === 'bullish') score += 0.8;
  else if (s4h.trend === 'bearish') score -= 0.8;

  // Price vs EMA200 on 1d
  if (s1d.ema200 != null) {
    if (price > s1d.ema200) score += 0.7;
    else score -= 0.7;
  }

  return clamp(score, -2.5, 2.5);
}

function computeMomentumScore(
  crypto: CryptoData | undefined,
  asset: Asset
): number {
  if (!crypto) return 0;
  const a = crypto[asset];
  let score = 0;

  // 24h price change
  if (a.chg24h > 3) score += 1;
  else if (a.chg24h > 1) score += 0.5;
  else if (a.chg24h < -3) score -= 1;
  else if (a.chg24h < -1) score -= 0.5;

  // Funding rate (in %, stored as percentage)
  if (a.fundingRate > 0.05) score -= 0.5;
  else if (a.fundingRate < -0.05) score += 0.5;

  // Open interest: we can't determine direction change easily, skip for now
  // (would need prev OI, not available in single snapshot)

  return clamp(score, -2, 2);
}

function computeMacroScore(macro: MacroData | undefined): number {
  if (!macro) return 0;
  let score = 0;

  if (macro.cpiYoY != null && macro.cpiPrev != null) {
    const prev = macro.cpiPrev ?? macro.cpiYoY;
    if (macro.cpiYoY < prev) score += 0.5;
    else if (macro.cpiYoY > prev) score -= 0.5;
  }

  if (macro.oil != null) {
    if (macro.oil < 75) score += 0.5;
    else if (macro.oil > 90) score -= 0.5;
  }

  if (macro.yield10y != null) {
    // If yield10y is relatively low, that's positive for risk assets
    if (macro.yield10y < 4) score += 0.5;
    else if (macro.yield10y > 5) score -= 0.5;
  }

  return clamp(score, -1.5, 1.5);
}

function computeSentimentScore(
  fearGreed: FearGreedData | undefined,
  etfFlows: ETFFlowsData | undefined
): number {
  let score = 0;

  if (fearGreed) {
    if (fearGreed.value < 25) score += 1; // extreme fear = contrarian buy
    else if (fearGreed.value > 75) score -= 0.5;
  }

  if (etfFlows) {
    if (etfFlows.net24h > 0) score += 0.5;
    else if (etfFlows.net24h < 0) score -= 0.5;
  }

  return clamp(score, -1, 1);
}

// ─── Narrative generation ─────────────────────────────────────────────────

function generateNarrative(
  score: number,
  components: ScoreComponents,
  crypto: CryptoData | undefined,
  macro: MacroData | undefined,
  smc: SMCAlgoResult,
  asset: Asset
): string {
  const parts: string[] = [];

  // Macro condition
  if (macro) {
    if (macro.dxy && macro.dxy.price < 100) parts.push('DXY cayendo');
    else if (macro.dxy && macro.dxy.price > 106) parts.push('DXY subiendo');

    if (macro.fedFunds != null) {
      if (macro.fedFunds < 3) parts.push('Fed en ciclo expansivo');
      else if (macro.fedFunds > 5) parts.push('Fed restrictiva');
      else parts.push('Fed en pausa');
    }

    if (macro.cpiYoY != null) {
      if (macro.cpiYoY > 4) parts.push(`CPI elevado (${macro.cpiYoY.toFixed(1)}%)`);
      else if (macro.cpiYoY < 2.5) parts.push(`CPI controlado (${macro.cpiYoY.toFixed(1)}%)`);
    }
  }

  // Technical condition
  const s1d = smc['1d'];
  const s4h = smc['4h'];
  if (s1d.trend !== 'ranging') {
    parts.push(`${asset} estructura ${s1d.trend === 'bullish' ? 'alcista' : 'bajista'} en 1D`);
  }
  if (s4h.demandOB && score > 0) {
    parts.push(
      `sobre OB demanda 4H ($${s4h.demandOB.low.toFixed(0)}–$${s4h.demandOB.high.toFixed(0)})`
    );
  }
  if (s4h.supplyOB && score < 0) {
    parts.push(
      `bajo OB supply 4H ($${s4h.supplyOB.low.toFixed(0)}–$${s4h.supplyOB.high.toFixed(0)})`
    );
  }
  if (s1d.ema200 && crypto) {
    const price = crypto[asset].price;
    if (price > s1d.ema200) parts.push('sobre EMA200');
    else parts.push('bajo EMA200');
  }

  // Select up to 3 most relevant conditions
  const selected = parts.slice(0, 3);

  let bias = '';
  let action = '';

  if (score > 5) {
    bias = 'sesgo alcista fuerte';
    action = 'buscar longs en pullback a OB o FVG';
  } else if (score > 3) {
    bias = 'sesgo alcista';
    action = 'buscar longs con confirmación en 1H';
  } else if (score > 0) {
    bias = 'sesgo neutral-alcista';
    action = 'esperar setup claro antes de entrar';
  } else if (score > -3) {
    bias = 'sesgo neutral-bajista';
    action = 'cautela, reducir tamaño de posición';
  } else if (score > -5) {
    bias = 'sesgo bajista';
    action = 'buscar shorts en rebote a Supply OB';
  } else {
    bias = 'sesgo bajista fuerte';
    action = 'evitar longs, gestionar riesgo activamente';
  }

  if (selected.length === 0) {
    return `Datos insuficientes → ${bias} → ${action}`;
  }

  return `${selected.join(' + ')} → ${bias} → ${action}`;
}

// ─── Hook ─────────────────────────────────────────────────────────────────

export function useMarketScore(
  crypto: CryptoData | undefined,
  macro: MacroData | undefined,
  fearGreed: FearGreedData | undefined,
  etfFlows: ETFFlowsData | undefined,
  smc: SMCAlgoResult,
  asset: Asset
): MarketScoreResult {
  return useMemo(() => {
    const price = crypto?.[asset]?.price ?? 0;

    const liq = computeLiquidityScore(macro, fearGreed);
    const tech = computeTechScore(smc, price);
    const mom = computeMomentumScore(crypto, asset);
    const mac = computeMacroScore(macro);
    const sent = computeSentimentScore(fearGreed, etfFlows);

    // Weighted total
    const raw =
      liq * 0.3 * 5 +   // liquidity range is -2..+2, weight 30%
      tech * 0.25 * 4 +  // tech range is -2.5..+2.5, weight 25%
      mom * 0.2 * 5 +    // momentum range is -2..+2, weight 20%
      mac * 0.15 * (10 / 1.5) + // macro range -1.5..+1.5, weight 15%
      sent * 0.1 * 10;   // sentiment range -1..+1, weight 10%

    const score = clamp(Math.round(raw * 10) / 10, -10, 10);

    const semaphore: Semaphore = score > 3 ? 'green' : score < -3 ? 'red' : 'yellow';
    const regime: Regime =
      semaphore === 'green' ? 'risk-on' : semaphore === 'red' ? 'risk-off' : 'transition';

    const bias =
      score > 3
        ? 'BULLISH'
        : score < -3
          ? 'BEARISH'
          : 'NEUTRAL';

    const narrative = generateNarrative(score, { liquidity: liq, technical: tech, momentum: mom, macro: mac, sentiment: sent }, crypto, macro, smc, asset);

    return {
      score,
      components: {
        liquidity: liq,
        technical: tech,
        momentum: mom,
        macro: mac,
        sentiment: sent,
      },
      semaphore,
      regime,
      narrative,
      bias,
      timestamp: Date.now(),
    };
  }, [crypto, macro, fearGreed, etfFlows, smc, asset]);
}
