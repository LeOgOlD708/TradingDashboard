import React, { useState } from 'react';
import type {
  MarketScoreResult,
  SMCAlgoResult,
  CryptoData,
  Asset,
  RiskCalcResult,
  FearGreedData,
} from '../types';
import { formatPrice, formatUSD } from '../lib/utils';

interface DecisionPanelProps {
  marketScore: MarketScoreResult;
  smc: SMCAlgoResult;
  crypto: CryptoData | undefined;
  asset: Asset;
  riskCalc: RiskCalcResult;
  fearGreed: FearGreedData | undefined;
}

interface Scenario {
  label: string;
  probability: number;
  activation: string;
  entry: string;
  sl: string;
  tp1: string;
  tp2: string;
  rr1: number;
  rr2: number;
  color: string;
}

function computeScenarios(
  score: number,
  smc: SMCAlgoResult,
  price: number,
  riskCalc: RiskCalcResult
): Scenario[] {
  const s4h = smc['4h'];
  const s1h = smc['1h'];
  const slDist = riskCalc.slDistanceUSD;
  const isBullish = score > 0;

  // Scenario 1: Continuation
  const contProb = Math.min(85, Math.max(30, Math.abs(score) * 8 + 40));
  const contColor = score > 3 ? '#00d09c' : score < -3 ? '#e24b4a' : '#f5a623';

  let s1: Scenario;
  if (isBullish) {
    const entryLevel = s4h.demandOB?.high ?? s1h.demandOB?.high ?? price * 0.99;
    const slLevel = s4h.demandOB?.low ?? entryLevel - slDist;
    const tp1 = entryLevel + slDist * 2.5;
    const tp2 = entryLevel + slDist * 4;
    s1 = {
      label: 'Continuation Long',
      probability: Math.round(contProb),
      activation: `Price retests $${formatPrice(entryLevel)} OB zone`,
      entry: `$${formatPrice(entryLevel)}`,
      sl: `$${formatPrice(slLevel)}`,
      tp1: `$${formatPrice(tp1)}`,
      tp2: `$${formatPrice(tp2)}`,
      rr1: 2.5,
      rr2: 4.0,
      color: '#00d09c',
    };
  } else {
    const entryLevel = s4h.supplyOB?.low ?? s1h.supplyOB?.low ?? price * 1.01;
    const slLevel = s4h.supplyOB?.high ?? entryLevel + slDist;
    const tp1 = entryLevel - slDist * 2.5;
    const tp2 = entryLevel - slDist * 4;
    s1 = {
      label: 'Continuation Short',
      probability: Math.round(contProb),
      activation: `Price retests $${formatPrice(entryLevel)} supply zone`,
      entry: `$${formatPrice(entryLevel)}`,
      sl: `$${formatPrice(slLevel)}`,
      tp1: `$${formatPrice(tp1)}`,
      tp2: `$${formatPrice(tp2)}`,
      rr1: 2.5,
      rr2: 4.0,
      color: '#e24b4a',
    };
  }

  // Scenario 2: Reversal
  const revProb = Math.min(60, Math.max(15, 50 - Math.abs(score) * 5));
  const revColor = isBullish ? '#e24b4a' : '#00d09c';
  const revEntry = price;
  const revSL = isBullish ? revEntry - slDist * 1.5 : revEntry + slDist * 1.5;
  const revTP1 = isBullish ? revEntry - slDist * 3 : revEntry + slDist * 3;
  const s2: Scenario = {
    label: isBullish ? 'Reversal Short' : 'Reversal Long',
    probability: Math.round(revProb),
    activation: `4H close ${isBullish ? 'below' : 'above'} $${formatPrice(s4h.lastSwingLow ?? price * 0.98)}`,
    entry: `$${formatPrice(revEntry)}`,
    sl: `$${formatPrice(revSL)}`,
    tp1: `$${formatPrice(revTP1)}`,
    tp2: `$${formatPrice(revTP1)} (same)`,
    rr1: 3.0,
    rr2: 3.0,
    color: revColor,
  };

  // Scenario 3: No Trade
  const s3: Scenario = {
    label: 'No Trade / Wait',
    probability: Math.max(5, 100 - s1.probability - s2.probability),
    activation: 'Score between -3 and +3 with no clear setup',
    entry: '—',
    sl: '—',
    tp1: '—',
    tp2: '—',
    rr1: 0,
    rr2: 0,
    color: '#8b8fa8',
  };

  return [s1, s2, s3];
}

interface ChecklistItem {
  label: string;
  auto: boolean;
  value: boolean | null;
  info?: string;
}

export function DecisionPanel({
  marketScore,
  smc,
  crypto,
  asset,
  riskCalc,
  fearGreed,
}: DecisionPanelProps) {
  const [noMacroEvent, setNoMacroEvent] = useState(false);
  const price = crypto?.[asset]?.price ?? 0;
  const fundingRate = crypto?.[asset]?.fundingRate ?? 0;
  const s4h = smc['4h'];

  const isPriceInDemandOB =
    s4h.demandOB != null && price >= s4h.demandOB.low && price <= s4h.demandOB.high;
  const isPriceInSupplyOB =
    s4h.supplyOB != null && price >= s4h.supplyOB.low && price <= s4h.supplyOB.high;
  const isPriceInZone = isPriceInDemandOB || isPriceInSupplyOB;

  const scenarios = computeScenarios(marketScore.score, smc, price, riskCalc);

  const biasColor =
    marketScore.bias === 'BULLISH'
      ? '#00d09c'
      : marketScore.bias === 'BEARISH'
        ? '#e24b4a'
        : '#f5a623';

  // Invalidation level
  const conditionLevel =
    marketScore.bias === 'BULLISH'
      ? s4h.demandOB?.low ?? s4h.lastSwingLow
      : s4h.supplyOB?.high ?? s4h.lastSwingHigh;
  const invalidLevel =
    marketScore.bias === 'BULLISH'
      ? s4h.lastSwingLow
      : s4h.lastSwingHigh;

  const checklist: ChecklistItem[] = [
    {
      label: 'Sesgo macro alineado',
      auto: true,
      value: Math.abs(marketScore.score) > 2,
      info: `Score: ${marketScore.score > 0 ? '+' : ''}${marketScore.score.toFixed(1)}`,
    },
    {
      label: 'Estructura técnica confirma',
      auto: true,
      value: s4h.trend !== 'ranging',
      info: `4H: ${s4h.trend}`,
    },
    {
      label: 'Precio en zona de valor',
      auto: true,
      value: isPriceInZone,
      info: isPriceInDemandOB ? 'In Demand OB' : isPriceInSupplyOB ? 'In Supply OB' : 'Price not in key zone',
    },
    {
      label: `Riesgo ≤ $${riskCalc.positionSizeUSD > 0 ? riskCalc.positionSizeUSD.toFixed(0) : '—'} max`,
      auto: true,
      value: true,
      info: `Max loss: $${riskCalc.positionSizeUSD > 0 ? (riskCalc.positionSizeUSD * (riskCalc.slDistancePct / 100)).toFixed(2) : '—'}`,
    },
    {
      label: 'No evento macro pendiente',
      auto: false,
      value: noMacroEvent,
      info: 'Manual — check FOMC/CPI calendar',
    },
    {
      label: 'Funding rate no extremo',
      auto: true,
      value: Math.abs(fundingRate) <= 0.05,
      info: `Funding: ${fundingRate >= 0 ? '+' : ''}${fundingRate.toFixed(4)}%`,
    },
  ];

  const checklistScore = checklist.filter((c) => c.value === true).length;

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: '#12141a',
        border: '1px solid #1e2130',
        borderLeft: `3px solid ${biasColor}`,
      }}
    >
      <div
        className="text-xs font-bold uppercase tracking-widest mb-4"
        style={{ color: biasColor }}
      >
        Decision Intelligence
      </div>

      {/* Sesgo del día */}
      <div className="mb-4">
        <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#8b8fa8' }}>
          Sesgo del Día
        </div>
        <div className="text-center py-3 rounded" style={{ background: '#1a1d27', border: `1px solid ${biasColor}33` }}>
          <div
            className="text-3xl font-bold tracking-widest mb-1"
            style={{ color: biasColor }}
          >
            {marketScore.bias}
          </div>
          {conditionLevel != null && (
            <div className="text-xs" style={{ color: '#8b8fa8' }}>
              Mientras precio se mantenga{' '}
              <span style={{ color: biasColor }}>
                {marketScore.bias === 'BULLISH' ? 'sobre' : 'bajo'} ${formatPrice(conditionLevel)}
              </span>
            </div>
          )}
          {invalidLevel != null && (
            <div className="text-xs mt-1" style={{ color: '#8b8fa8' }}>
              Invalidación: cierre 4H{' '}
              <span style={{ color: '#f5a623' }}>
                {marketScore.bias === 'BULLISH' ? 'bajo' : 'sobre'} ${formatPrice(invalidLevel)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Scenarios */}
      <div className="mb-4">
        <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#8b8fa8' }}>
          Escenarios
        </div>
        <div className="space-y-2">
          {scenarios.map((sc, idx) => (
            <div
              key={idx}
              className="p-3 rounded"
              style={{
                background: '#1a1d27',
                border: '1px solid #1e2130',
                borderLeft: `2px solid ${sc.color}`,
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold" style={{ color: sc.color }}>
                  {sc.label}
                </span>
                <div className="flex items-center gap-1">
                  <div
                    className="h-1.5 rounded-full"
                    style={{ width: sc.probability, background: sc.color, opacity: 0.6 }}
                  />
                  <span className="font-mono text-xs" style={{ color: sc.color }}>
                    {sc.probability}%
                  </span>
                </div>
              </div>
              <div className="text-xs text-[#8b8fa8] mb-2">{sc.activation}</div>
              {sc.entry !== '—' && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <div className="flex justify-between">
                    <span className="text-xs text-[#8b8fa8]">Entry</span>
                    <span className="font-mono text-xs" style={{ color: '#e8eaf0' }}>{sc.entry}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-[#8b8fa8]">SL</span>
                    <span className="font-mono text-xs" style={{ color: '#e24b4a' }}>{sc.sl}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-[#8b8fa8]">TP1 ({sc.rr1.toFixed(1)}R)</span>
                    <span className="font-mono text-xs" style={{ color: '#00d09c' }}>{sc.tp1}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-[#8b8fa8]">TP2 ({sc.rr2.toFixed(1)}R)</span>
                    <span className="font-mono text-xs" style={{ color: '#00d09c' }}>{sc.tp2}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Checklist */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8b8fa8' }}>
            Pre-Trade Checklist
          </div>
          <span
            className="font-mono text-xs font-bold"
            style={{
              color: checklistScore >= 5 ? '#00d09c' : checklistScore >= 3 ? '#f5a623' : '#e24b4a',
            }}
          >
            {checklistScore}/{checklist.length}
          </span>
        </div>
        <div className="space-y-1.5">
          {checklist.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-2 rounded"
              style={{ background: '#1a1d27' }}
            >
              {item.auto ? (
                <div
                  className="w-4 h-4 rounded flex items-center justify-center shrink-0"
                  style={{
                    background:
                      item.value === true
                        ? '#00d09c22'
                        : item.value === false
                          ? '#e24b4a22'
                          : '#1e2130',
                    border: `1px solid ${item.value === true ? '#00d09c44' : item.value === false ? '#e24b4a44' : '#1e2130'}`,
                  }}
                >
                  <span
                    style={{
                      color: item.value === true ? '#00d09c' : item.value === false ? '#e24b4a' : '#8b8fa8',
                      fontSize: 10,
                    }}
                  >
                    {item.value === true ? '✓' : item.value === false ? '✗' : '?'}
                  </span>
                </div>
              ) : (
                <button
                  onClick={() => setNoMacroEvent(!noMacroEvent)}
                  className="w-4 h-4 rounded flex items-center justify-center shrink-0"
                  style={{
                    background: item.value ? '#00d09c22' : '#1a1d27',
                    border: `1px solid ${item.value ? '#00d09c44' : '#1e2130'}`,
                  }}
                >
                  <span style={{ color: item.value ? '#00d09c' : '#8b8fa8', fontSize: 10 }}>
                    {item.value ? '✓' : '○'}
                  </span>
                </button>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-xs" style={{ color: item.value ? '#e8eaf0' : '#8b8fa8' }}>
                  {item.label}
                </div>
                {item.info && (
                  <div className="text-xs" style={{ color: '#8b8fa8' }}>{item.info}</div>
                )}
              </div>
              {!item.auto && (
                <span className="text-xs" style={{ color: '#8b8fa8' }}>Manual</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
