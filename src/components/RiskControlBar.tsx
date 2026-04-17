import React from 'react';
import { useDashboardStore } from '../store';
import { useRiskCalc } from '../hooks/useRiskCalc';
import { useCryptoData } from '../hooks/useDataFetch';
import { formatPrice, formatPct, formatUSD } from '../lib/utils';
import type { Asset } from '../types';

const ASSETS: Asset[] = ['BTC', 'SOL', 'ETH'];

const RISK_COLORS: Record<string, string> = {
  EXTREME: '#e24b4a',
  HIGH: '#f5a623',
  MODERATE: '#f5a623',
  LOW: '#00d09c',
};

export function RiskControlBar() {
  const { riskParams, setRiskParams } = useDashboardStore();
  const { data: crypto, isLoading } = useCryptoData();

  const currentPrice = crypto?.[riskParams.asset]?.price ?? 0;
  const chg24h = crypto?.[riskParams.asset]?.chg24h ?? null;

  const risk = useRiskCalc(
    riskParams.capital,
    riskParams.leverage,
    riskParams.maxLoss,
    currentPrice
  );

  return (
    <div
      className="sticky top-0 z-50 flex items-center justify-between gap-4 px-4 h-16"
      style={{
        background: '#12141a',
        borderBottom: '1px solid #1e2130',
        minWidth: 0,
      }}
    >
      {/* Left: Asset selector + price */}
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-xs font-medium text-[#8b8fa8] uppercase tracking-wider">Asset</span>
        <div className="flex gap-1">
          {ASSETS.map((a) => (
            <button
              key={a}
              onClick={() => setRiskParams({ asset: a })}
              className="btn"
              style={{
                background: riskParams.asset === a ? '#2962ff' : 'transparent',
                border: `1px solid ${riskParams.asset === a ? '#2962ff' : '#1e2130'}`,
                color: riskParams.asset === a ? '#fff' : '#8b8fa8',
                padding: '4px 10px',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              {a}
            </button>
          ))}
        </div>
        <div className="flex flex-col items-start">
          <span
            className="font-mono text-sm font-semibold"
            style={{ color: '#e8eaf0' }}
          >
            {isLoading ? '—' : `$${formatPrice(currentPrice)}`}
          </span>
          {chg24h != null && (
            <span
              className="font-mono text-xs"
              style={{ color: chg24h >= 0 ? '#00d09c' : '#e24b4a' }}
            >
              {formatPct(chg24h)}
            </span>
          )}
        </div>
      </div>

      {/* Center: Inputs */}
      <div className="flex items-center gap-4 flex-1 justify-center">
        <label className="flex items-center gap-2">
          <span className="text-xs text-[#8b8fa8]">Capital</span>
          <input
            type="number"
            value={riskParams.capital}
            onChange={(e) => setRiskParams({ capital: parseFloat(e.target.value) || 0 })}
            style={{ width: 72 }}
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="text-xs text-[#8b8fa8]">Leverage</span>
          <input
            type="number"
            value={riskParams.leverage}
            onChange={(e) => setRiskParams({ leverage: parseFloat(e.target.value) || 1 })}
            style={{ width: 52 }}
          />
          <span className="text-xs text-[#8b8fa8]">x</span>
        </label>
        <label className="flex items-center gap-2">
          <span className="text-xs text-[#8b8fa8]">Max Loss</span>
          <input
            type="number"
            value={riskParams.maxLoss}
            onChange={(e) => setRiskParams({ maxLoss: parseFloat(e.target.value) || 0 })}
            style={{ width: 52 }}
          />
          <span className="text-xs text-[#8b8fa8]">$</span>
        </label>
      </div>

      {/* Right: Computed outputs */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex flex-col items-end">
          <span className="text-xs text-[#8b8fa8]">Position</span>
          <span className="font-mono text-sm" style={{ color: '#e8eaf0' }}>
            {formatUSD(risk.positionSizeUSD, 0)}
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs text-[#8b8fa8]">SL %</span>
          <span className="font-mono text-sm" style={{ color: '#f5a623' }}>
            {risk.slDistancePct.toFixed(3)}%
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs text-[#8b8fa8]">SL $</span>
          <span className="font-mono text-sm" style={{ color: '#f5a623' }}>
            {formatUSD(risk.slDistanceUSD, 2)}
          </span>
        </div>
        <div
          className="flex items-center px-3 py-1 rounded"
          style={{
            background: RISK_COLORS[risk.riskAlert] + '22',
            border: `1px solid ${RISK_COLORS[risk.riskAlert]}44`,
          }}
        >
          <span
            className="text-xs font-bold tracking-wider"
            style={{ color: RISK_COLORS[risk.riskAlert] }}
          >
            {risk.riskAlert}
          </span>
        </div>
      </div>
    </div>
  );
}
