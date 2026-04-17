import React from 'react';
import type { MacroData, FearGreedData, ETFFlowsData } from '../types';
import {
  formatPrice,
  formatPct,
  formatCompact,
  nextFOMC,
  colorForChange,
} from '../lib/utils';

interface MacroPanelProps {
  macro: MacroData | undefined;
  macroLoading: boolean;
  fearGreed: FearGreedData | undefined;
  fearGreedLoading: boolean;
  etfFlows: ETFFlowsData | undefined;
  etfFlowsLoading: boolean;
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div
      className="text-xs font-semibold uppercase tracking-wider mb-3"
      style={{ color: '#8b8fa8' }}
    >
      {title}
    </div>
  );
}

function DataRow({
  label,
  value,
  sub,
  color,
  mono = true,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-xs text-[#8b8fa8]">{label}</span>
      <div className="flex flex-col items-end">
        <span
          className={`text-sm ${mono ? 'font-mono' : ''}`}
          style={{ color: color ?? '#e8eaf0' }}
        >
          {value}
        </span>
        {sub && <span className="text-xs text-[#8b8fa8]">{sub}</span>}
      </div>
    </div>
  );
}

function FearGreedGauge({ value }: { value: number }) {
  const pct = value;
  let color = '#e24b4a';
  if (value > 74) color = '#e24b4a';
  else if (value > 54) color = '#f5a623';
  else if (value > 44) color = '#f5a623';
  else if (value > 24) color = '#f5a623';
  else color = '#00d09c';

  const label =
    value >= 75 ? 'Extreme Greed' :
    value >= 55 ? 'Greed' :
    value >= 45 ? 'Neutral' :
    value >= 25 ? 'Fear' : 'Extreme Fear';

  return (
    <div className="mt-2">
      <div className="flex justify-between mb-1">
        <span className="font-mono text-lg font-bold" style={{ color }}>{value}</span>
        <span className="text-xs font-medium" style={{ color }}>{label}</span>
      </div>
      <div
        className="relative h-2 rounded-full overflow-hidden"
        style={{ background: '#1e2130' }}
      >
        <div
          className="absolute top-0 left-0 h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(to right, #00d09c 0%, #f5a623 50%, #e24b4a 100%)`,
          }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-[#8b8fa8]">Fear</span>
        <span className="text-xs text-[#8b8fa8]">Greed</span>
      </div>
    </div>
  );
}

const ETF_TICKERS = ['IBIT', 'FBTC', 'GBTC', 'ARKB', 'BITB'] as const;

export function MacroPanel({
  macro,
  macroLoading,
  fearGreed,
  fearGreedLoading,
  etfFlows,
  etfFlowsLoading,
}: MacroPanelProps) {
  const fomc = nextFOMC();

  const spreadColor =
    macro?.spread2y10y == null
      ? '#8b8fa8'
      : macro.spread2y10y >= 0
        ? '#00d09c'
        : '#e24b4a';

  const dxyColor =
    macro?.dxy == null
      ? '#8b8fa8'
      : macro.dxy.price < 100
        ? '#00d09c'
        : macro.dxy.price > 106
          ? '#e24b4a'
          : '#e8eaf0';

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: '#12141a',
        border: '1px solid #1e2130',
        borderLeft: '3px solid #2962ff',
      }}
    >
      <div
        className="text-xs font-bold uppercase tracking-widest mb-4"
        style={{ color: '#2962ff' }}
      >
        Macro Intelligence
      </div>

      {/* Rates & Fed */}
      <div className="mb-4">
        <SectionHeader title="Rates & Fed" />
        <DataRow
          label="Fed Funds Rate"
          value={macro?.fedFunds != null ? `${macro.fedFunds.toFixed(2)}%` : '—'}
          color={macro?.fedFunds != null && macro.fedFunds < 3 ? '#00d09c' : '#e8eaf0'}
        />
        <DataRow
          label="10Y Treasury"
          value={macro?.yield10y != null ? `${macro.yield10y.toFixed(2)}%` : '—'}
        />
        <DataRow
          label="2Y Treasury"
          value={macro?.yield2y != null ? `${macro.yield2y.toFixed(2)}%` : '—'}
        />
        <DataRow
          label="2Y-10Y Spread"
          value={
            macro?.spread2y10y != null
              ? `${macro.spread2y10y >= 0 ? '+' : ''}${macro.spread2y10y.toFixed(2)}%`
              : '—'
          }
          sub={macro?.spread2y10y != null && macro.spread2y10y < 0 ? 'Inverted' : 'Normal'}
          color={spreadColor}
        />
        <DataRow
          label="Next FOMC"
          value={fomc.daysUntil >= 0 ? `${fomc.daysUntil}d` : '—'}
          sub={fomc.date}
          color={fomc.daysUntil <= 7 ? '#f5a623' : '#e8eaf0'}
        />
      </div>

      <div style={{ borderTop: '1px solid #1e2130', marginBottom: 16, paddingTop: 16 }}>
        {/* DXY */}
        <SectionHeader title="DXY + Correlation" />
        <DataRow
          label="DXY Index"
          value={macro?.dxy?.price != null ? macro.dxy.price.toFixed(2) : '—'}
          sub={
            macro?.dxy?.chg1d != null
              ? formatPct(macro.dxy.chg1d) + ' 1D'
              : undefined
          }
          color={dxyColor}
        />
        <div className="mt-1 text-xs" style={{ color: '#8b8fa8' }}>
          {macro?.dxy?.price != null && macro.dxy.price < 100
            ? '↓ BTC inverse correlation active — tailwind'
            : macro?.dxy?.price != null && macro.dxy.price > 106
              ? '↑ DXY elevated — headwind for crypto'
              : 'BTC / DXY inverse correlation'}
        </div>
      </div>

      <div style={{ borderTop: '1px solid #1e2130', marginBottom: 16, paddingTop: 16 }}>
        {/* Inflation */}
        <SectionHeader title="Inflation" />
        <DataRow
          label="CPI YoY"
          value={macro?.cpiYoY != null ? `${macro.cpiYoY.toFixed(2)}%` : '—'}
          color={
            macro?.cpiYoY != null
              ? macro.cpiYoY < 2.5
                ? '#00d09c'
                : macro.cpiYoY > 4
                  ? '#e24b4a'
                  : '#f5a623'
              : '#8b8fa8'
          }
        />
        <DataRow
          label="CPI Index"
          value={macro?.cpiLast != null ? macro.cpiLast.toFixed(1) : '—'}
        />
        <DataRow
          label="WTI Oil"
          value={macro?.oil != null ? `$${macro.oil.toFixed(2)}` : '—'}
          color={
            macro?.oil != null
              ? macro.oil < 75
                ? '#00d09c'
                : macro.oil > 90
                  ? '#e24b4a'
                  : '#e8eaf0'
              : '#8b8fa8'
          }
        />
      </div>

      <div style={{ borderTop: '1px solid #1e2130', marginBottom: 16, paddingTop: 16 }}>
        {/* Fear & Greed */}
        <SectionHeader title="Fear & Greed Index" />
        {fearGreedLoading || fearGreed == null ? (
          <div className="text-xs text-[#8b8fa8]">Loading...</div>
        ) : (
          <FearGreedGauge value={fearGreed.value} />
        )}
      </div>

      <div style={{ borderTop: '1px solid #1e2130', paddingTop: 16 }}>
        {/* ETF Flows */}
        <SectionHeader title="BTC ETF Flows" />
        {etfFlowsLoading || etfFlows == null ? (
          <div className="text-xs text-[#8b8fa8]">Loading...</div>
        ) : (
          <>
            <div className="mb-2">
              {ETF_TICKERS.map((t) => {
                const d = etfFlows.tickers[t];
                if (!d) return null;
                return (
                  <div key={t} className="flex items-center justify-between py-0.5">
                    <span className="text-xs text-[#8b8fa8] w-10">{t}</span>
                    <span className="font-mono text-xs" style={{ color: '#e8eaf0' }}>
                      ${formatPrice(d.price, 2)}
                    </span>
                    <span
                      className="font-mono text-xs w-16 text-right"
                      style={{ color: d.chg1d >= 0 ? '#00d09c' : '#e24b4a' }}
                    >
                      {formatPct(d.chg1d)}
                    </span>
                    <span
                      className="font-mono text-xs w-20 text-right"
                      style={{ color: d.flowProxy >= 0 ? '#00d09c' : '#e24b4a' }}
                    >
                      {formatCompact(d.flowProxy)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#8b8fa8]">Net Flow 24H</span>
              <span
                className="font-mono text-sm font-semibold"
                style={{ color: etfFlows.net24h >= 0 ? '#00d09c' : '#e24b4a' }}
              >
                {formatCompact(etfFlows.net24h)}
              </span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-xs text-[#8b8fa8]">Signal</span>
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded"
                style={{
                  background:
                    etfFlows.signal === 'accumulation'
                      ? '#00d09c22'
                      : etfFlows.signal === 'distribution'
                        ? '#e24b4a22'
                        : '#1a1d27',
                  color:
                    etfFlows.signal === 'accumulation'
                      ? '#00d09c'
                      : etfFlows.signal === 'distribution'
                        ? '#e24b4a'
                        : '#8b8fa8',
                  border: '1px solid',
                  borderColor:
                    etfFlows.signal === 'accumulation'
                      ? '#00d09c44'
                      : etfFlows.signal === 'distribution'
                        ? '#e24b4a44'
                        : '#1e2130',
                }}
              >
                {etfFlows.signal.toUpperCase()}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
