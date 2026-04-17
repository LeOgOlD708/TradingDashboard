import React from 'react';
import { useDashboardStore } from './store';
import { useCryptoData, useMacroData, useFearGreed, useETFFlows } from './hooks/useDataFetch';
import { useSMCAlgo } from './hooks/useSMCAlgo';
import { useMarketScore } from './hooks/useMarketScore';
import { useRiskCalc } from './hooks/useRiskCalc';
import { RiskControlBar } from './components/RiskControlBar';
import { CommandCenter } from './components/CommandCenter';
import { MacroPanel } from './components/MacroPanel';
import { TechnicalPanel } from './components/TechnicalPanel';
import { DecisionPanel } from './components/DecisionPanel';
import { formatTimeAgo } from './lib/utils';

export default function App() {
  const { riskParams } = useDashboardStore();

  // Data fetching
  const { data: crypto, isLoading: cryptoLoading } = useCryptoData();
  const { data: macro, isLoading: macroLoading } = useMacroData();
  const { data: fearGreed, isLoading: fgLoading } = useFearGreed();
  const { data: etfFlows, isLoading: etfLoading } = useETFFlows();

  // SMC analysis
  const smc = useSMCAlgo(riskParams.asset);

  // Market score
  const marketScore = useMarketScore(crypto, macro, fearGreed, etfFlows, smc, riskParams.asset);

  // Risk calculator
  const currentPrice = crypto?.[riskParams.asset]?.price ?? 0;
  const riskCalc = useRiskCalc(riskParams.capital, riskParams.leverage, riskParams.maxLoss, currentPrice);

  const isLoadingCore = cryptoLoading || smc.isLoading;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: '#0a0b0f', color: '#e8eaf0' }}
    >
      {/* Sticky Risk Control Bar */}
      <RiskControlBar />

      {/* Main Content */}
      <div className="flex-1 p-4 space-y-4" style={{ maxWidth: 1600, margin: '0 auto', width: '100%' }}>

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold" style={{ color: '#e8eaf0' }}>
              Trading Intelligence Dashboard
            </h1>
            <p className="text-xs" style={{ color: '#8b8fa8' }}>
              {riskParams.asset}/USDT · SMC + Macro · Live data
            </p>
          </div>
          <div className="flex items-center gap-3">
            {crypto?.timestamp && (
              <span className="text-xs" style={{ color: '#8b8fa8' }}>
                Last update: {formatTimeAgo(crypto.timestamp)}
              </span>
            )}
            {isLoadingCore && (
              <div className="flex items-center gap-1.5">
                <div
                  className="w-2 h-2 rounded-full animate-pulse-slow"
                  style={{ background: '#f5a623' }}
                />
                <span className="text-xs" style={{ color: '#f5a623' }}>Loading...</span>
              </div>
            )}
          </div>
        </div>

        {/* Command Center */}
        <CommandCenter marketScore={marketScore} isLoading={isLoadingCore} />

        {/* Bottom Grid: 3 columns */}
        <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          {/* Macro Panel */}
          <MacroPanel
            macro={macro}
            macroLoading={macroLoading}
            fearGreed={fearGreed}
            fearGreedLoading={fgLoading}
            etfFlows={etfFlows}
            etfFlowsLoading={etfLoading}
          />

          {/* Technical / SMC Panel */}
          <TechnicalPanel smc={smc} />

          {/* Decision Panel */}
          <DecisionPanel
            marketScore={marketScore}
            smc={smc}
            crypto={crypto}
            asset={riskParams.asset}
            riskCalc={riskCalc}
            fearGreed={fearGreed}
          />
        </div>

        {/* Crypto Stats Row */}
        <div className="grid grid-cols-3 gap-4">
          {(['BTC', 'SOL', 'ETH'] as const).map((a) => {
            const d = crypto?.[a];
            const isSelected = riskParams.asset === a;
            return (
              <div
                key={a}
                className="p-3 rounded-lg"
                style={{
                  background: '#12141a',
                  border: `1px solid ${isSelected ? '#2962ff44' : '#1e2130'}`,
                  borderLeft: `3px solid ${d?.chg24h && d.chg24h > 0 ? '#00d09c' : d?.chg24h && d.chg24h < 0 ? '#e24b4a' : '#1e2130'}`,
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold" style={{ color: isSelected ? '#2962ff' : '#e8eaf0' }}>
                    {a}/USDT
                  </span>
                  {isSelected && (
                    <span
                      className="text-xs px-1.5 py-0.5 rounded"
                      style={{ background: '#2962ff22', color: '#2962ff', border: '1px solid #2962ff44' }}
                    >
                      Active
                    </span>
                  )}
                </div>
                <div
                  className="font-mono text-xl font-bold mb-1"
                  style={{ color: '#e8eaf0' }}
                >
                  {d ? `$${d.price >= 1000 ? d.price.toLocaleString('en-US', { maximumFractionDigits: 0 }) : d.price.toFixed(2)}` : '—'}
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className="font-mono text-sm"
                    style={{ color: d?.chg24h != null ? (d.chg24h >= 0 ? '#00d09c' : '#e24b4a') : '#8b8fa8' }}
                  >
                    {d?.chg24h != null ? `${d.chg24h >= 0 ? '+' : ''}${d.chg24h.toFixed(2)}%` : '—'}
                  </span>
                  <span className="text-xs" style={{ color: '#8b8fa8' }}>24H</span>
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <div className="flex flex-col">
                    <span className="text-xs" style={{ color: '#8b8fa8' }}>Funding</span>
                    <span
                      className="font-mono text-xs"
                      style={{
                        color: d?.fundingRate != null
                          ? Math.abs(d.fundingRate) > 0.05
                            ? '#e24b4a'
                            : '#00d09c'
                          : '#8b8fa8',
                      }}
                    >
                      {d?.fundingRate != null ? `${d.fundingRate >= 0 ? '+' : ''}${d.fundingRate.toFixed(4)}%` : '—'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs" style={{ color: '#8b8fa8' }}>OI</span>
                    <span className="font-mono text-xs" style={{ color: '#e8eaf0' }}>
                      {d?.openInterest != null
                        ? d.openInterest >= 1000
                          ? `${(d.openInterest / 1000).toFixed(1)}K`
                          : d.openInterest.toFixed(0)
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="text-xs text-center pb-4" style={{ color: '#8b8fa8' }}>
          Trading Intelligence Dashboard · Data: Binance, FRED, Alternative.me, Yahoo Finance · For educational purposes only
        </div>
      </div>
    </div>
  );
}
