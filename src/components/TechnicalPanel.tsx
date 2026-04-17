import React, { useState } from 'react';
import type { SMCAlgoResult, SMCZones, OrderBlock, Direction } from '../types';
import { useDashboardStore } from '../store';
import { formatPrice, trendColor, trendLabel } from '../lib/utils';

interface TechnicalPanelProps {
  smc: SMCAlgoResult;
}

const TFS = ['1d', '4h', '1h', '15m'] as const;
type TFKey = typeof TFS[number];

function TFLabel({ tf }: { tf: TFKey }) {
  return <span className="font-mono text-xs text-[#8b8fa8]">{tf.toUpperCase()}</span>;
}

function Chip({ text, color }: { text: string; color: string }) {
  return (
    <span
      className="text-xs px-2 py-0.5 rounded font-medium"
      style={{
        background: color + '22',
        color,
        border: `1px solid ${color}44`,
      }}
    >
      {text}
    </span>
  );
}

function StrengthDots({ strength }: { strength: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="w-1.5 h-1.5 rounded-full"
          style={{ background: i <= strength ? '#f5a623' : '#1e2130' }}
        />
      ))}
    </div>
  );
}

function ZoneRow({ label, zone }: { label: string; zone: OrderBlock | null }) {
  if (!zone) {
    return (
      <div className="flex items-center justify-between py-1">
        <span className="text-xs text-[#8b8fa8]">{label}</span>
        <span className="text-xs text-[#8b8fa8]">—</span>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-xs text-[#8b8fa8]">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs" style={{ color: '#e8eaf0' }}>
          ${formatPrice(zone.low)} – ${formatPrice(zone.high)}
        </span>
        <StrengthDots strength={zone.strength} />
        <Chip
          text={zone.source === 'algo' ? 'ALGO' : 'MANUAL'}
          color={zone.source === 'algo' ? '#2962ff' : '#f5a623'}
        />
      </div>
    </div>
  );
}

export function TechnicalPanel({ smc }: TechnicalPanelProps) {
  const { smcZones, setSMCZones } = useDashboardStore();
  const [manualOpen, setManualOpen] = useState(true);

  function applyAlgoToManual() {
    const s4h = smc['4h'];
    const s1h = smc['1h'];
    setSMCZones({
      supplyOB: s4h.supplyOB ?? s1h.supplyOB,
      demandOB: s4h.demandOB ?? s1h.demandOB,
      bsl: s4h.bsl,
      ssl: s4h.ssl,
      fvg: s4h.fvg ?? s1h.fvg,
      bos: s4h.lastBOS ?? s1h.lastBOS,
      choch: s4h.lastCHoCH ?? s1h.lastCHoCH,
      lastSwingHigh: s4h.lastSwingHigh,
      lastSwingLow: s4h.lastSwingLow,
    });
  }

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: '#12141a',
        border: '1px solid #1e2130',
        borderLeft: '3px solid #f5a623',
      }}
    >
      <div className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: '#f5a623' }}>
        SMC Technical Analysis
      </div>

      {/* MTF Structure Table */}
      <div className="mb-4">
        <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#8b8fa8' }}>
          Multi-Timeframe Structure (ALGO)
        </div>
        <div
          className="rounded overflow-hidden"
          style={{ border: '1px solid #1e2130' }}
        >
          <div
            className="grid grid-cols-4 px-3 py-1.5"
            style={{ background: '#1a1d27', borderBottom: '1px solid #1e2130' }}
          >
            <span className="text-xs text-[#8b8fa8]">TF</span>
            <span className="text-xs text-[#8b8fa8]">Trend</span>
            <span className="text-xs text-[#8b8fa8]">Last BOS</span>
            <span className="text-xs text-[#8b8fa8]">CHoCH</span>
          </div>
          {TFS.map((tf) => {
            const s = smc[tf];
            return (
              <div
                key={tf}
                className="grid grid-cols-4 px-3 py-2 items-center"
                style={{ borderBottom: '1px solid #1e2130' }}
              >
                <TFLabel tf={tf} />
                <span
                  className="text-xs font-medium"
                  style={{ color: trendColor(s.trend) }}
                >
                  {trendLabel(s.trend)}
                </span>
                <span className="text-xs font-mono" style={{ color: '#8b8fa8' }}>
                  {s.lastBOS
                    ? `${s.lastBOS.type === 'bullish' ? '↑' : '↓'} $${formatPrice(s.lastBOS.level)}`
                    : '—'}
                </span>
                <span className="text-xs font-mono" style={{ color: '#f5a623' }}>
                  {s.lastCHoCH
                    ? `${s.lastCHoCH.type === 'bullish' ? '↑' : '↓'} $${formatPrice(s.lastCHoCH.level)}`
                    : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detected Zones (4H) */}
      <div className="mb-4">
        <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#8b8fa8' }}>
          Detected Zones — 4H (ALGO)
        </div>
        <ZoneRow label="Supply OB" zone={smc['4h'].supplyOB} />
        <ZoneRow label="Demand OB" zone={smc['4h'].demandOB} />
        <div className="flex items-center justify-between py-1">
          <span className="text-xs text-[#8b8fa8]">BSL (Buy Side Liq)</span>
          <span className="font-mono text-xs" style={{ color: '#e8eaf0' }}>
            {smc['4h'].bsl != null ? `$${formatPrice(smc['4h'].bsl)}` : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between py-1">
          <span className="text-xs text-[#8b8fa8]">SSL (Sell Side Liq)</span>
          <span className="font-mono text-xs" style={{ color: '#e8eaf0' }}>
            {smc['4h'].ssl != null ? `$${formatPrice(smc['4h'].ssl)}` : '—'}
          </span>
        </div>
        {smc['4h'].fvg && (
          <div className="flex items-center justify-between py-1">
            <span className="text-xs text-[#8b8fa8]">FVG</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs" style={{ color: '#e8eaf0' }}>
                ${formatPrice(smc['4h'].fvg.low)} – ${formatPrice(smc['4h'].fvg.high)}
              </span>
              <Chip
                text={smc['4h'].fvg.type.toUpperCase()}
                color={smc['4h'].fvg.type === 'bullish' ? '#00d09c' : '#e24b4a'}
              />
            </div>
          </div>
        )}
        {smc['4h'].ema200 != null && (
          <div className="flex items-center justify-between py-1">
            <span className="text-xs text-[#8b8fa8]">EMA 200</span>
            <span className="font-mono text-xs" style={{ color: '#2962ff' }}>
              ${formatPrice(smc['4h'].ema200)}
            </span>
          </div>
        )}
        <div className="mt-2">
          <button
            className="btn btn-primary text-xs w-full"
            onClick={applyAlgoToManual}
            style={{ background: '#2962ff22', color: '#2962ff', border: '1px solid #2962ff44' }}
          >
            Apply Algo to Manual →
          </button>
        </div>
      </div>

      {/* Manual Zones */}
      <div>
        <div
          className="flex items-center justify-between cursor-pointer mb-2"
          onClick={() => setManualOpen(!manualOpen)}
        >
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8b8fa8' }}>
            Manual Zones (Editable)
          </div>
          <span className="text-xs text-[#8b8fa8]">{manualOpen ? '▲' : '▼'}</span>
        </div>
        {manualOpen && (
          <div className="space-y-3">
            {/* Supply OB */}
            <div
              className="p-3 rounded"
              style={{ background: '#1a1d27', border: '1px solid #1e2130', borderLeft: '2px solid #e24b4a' }}
            >
              <div className="text-xs text-[#8b8fa8] mb-2">Supply OB (MANUAL)</div>
              <div className="flex gap-2 flex-wrap items-center">
                <input
                  type="number"
                  placeholder="High"
                  value={smcZones.supplyOB?.high ?? ''}
                  onChange={(e) =>
                    setSMCZones({
                      supplyOB: {
                        high: parseFloat(e.target.value) || 0,
                        low: smcZones.supplyOB?.low ?? 0,
                        strength: smcZones.supplyOB?.strength ?? 3,
                        source: 'manual',
                      },
                    })
                  }
                  style={{ width: 90 }}
                />
                <input
                  type="number"
                  placeholder="Low"
                  value={smcZones.supplyOB?.low ?? ''}
                  onChange={(e) =>
                    setSMCZones({
                      supplyOB: {
                        high: smcZones.supplyOB?.high ?? 0,
                        low: parseFloat(e.target.value) || 0,
                        strength: smcZones.supplyOB?.strength ?? 3,
                        source: 'manual',
                      },
                    })
                  }
                  style={{ width: 90 }}
                />
                <select
                  value={smcZones.supplyOB?.strength ?? 3}
                  onChange={(e) =>
                    setSMCZones({
                      supplyOB: {
                        ...smcZones.supplyOB,
                        high: smcZones.supplyOB?.high ?? 0,
                        low: smcZones.supplyOB?.low ?? 0,
                        strength: parseInt(e.target.value),
                        source: 'manual',
                      },
                    })
                  }
                  style={{
                    background: '#0a0b0f',
                    border: '1px solid #1e2130',
                    color: '#e8eaf0',
                    borderRadius: 4,
                    padding: '4px 8px',
                    fontSize: 12,
                  }}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>Str {n}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Demand OB */}
            <div
              className="p-3 rounded"
              style={{ background: '#1a1d27', border: '1px solid #1e2130', borderLeft: '2px solid #00d09c' }}
            >
              <div className="text-xs text-[#8b8fa8] mb-2">Demand OB (MANUAL)</div>
              <div className="flex gap-2 flex-wrap items-center">
                <input
                  type="number"
                  placeholder="High"
                  value={smcZones.demandOB?.high ?? ''}
                  onChange={(e) =>
                    setSMCZones({
                      demandOB: {
                        high: parseFloat(e.target.value) || 0,
                        low: smcZones.demandOB?.low ?? 0,
                        strength: smcZones.demandOB?.strength ?? 3,
                        source: 'manual',
                      },
                    })
                  }
                  style={{ width: 90 }}
                />
                <input
                  type="number"
                  placeholder="Low"
                  value={smcZones.demandOB?.low ?? ''}
                  onChange={(e) =>
                    setSMCZones({
                      demandOB: {
                        high: smcZones.demandOB?.high ?? 0,
                        low: parseFloat(e.target.value) || 0,
                        strength: smcZones.demandOB?.strength ?? 3,
                        source: 'manual',
                      },
                    })
                  }
                  style={{ width: 90 }}
                />
                <select
                  value={smcZones.demandOB?.strength ?? 3}
                  onChange={(e) =>
                    setSMCZones({
                      demandOB: {
                        ...smcZones.demandOB,
                        high: smcZones.demandOB?.high ?? 0,
                        low: smcZones.demandOB?.low ?? 0,
                        strength: parseInt(e.target.value),
                        source: 'manual',
                      },
                    })
                  }
                  style={{
                    background: '#0a0b0f',
                    border: '1px solid #1e2130',
                    color: '#e8eaf0',
                    borderRadius: 4,
                    padding: '4px 8px',
                    fontSize: 12,
                  }}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>Str {n}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Levels */}
            <div className="flex gap-3">
              <div className="flex-1">
                <div className="text-xs text-[#8b8fa8] mb-1">BSL Level</div>
                <input
                  type="number"
                  placeholder="Price"
                  value={smcZones.bsl ?? ''}
                  onChange={(e) => setSMCZones({ bsl: parseFloat(e.target.value) || null })}
                  className="w-full"
                />
              </div>
              <div className="flex-1">
                <div className="text-xs text-[#8b8fa8] mb-1">SSL Level</div>
                <input
                  type="number"
                  placeholder="Price"
                  value={smcZones.ssl ?? ''}
                  onChange={(e) => setSMCZones({ ssl: parseFloat(e.target.value) || null })}
                  className="w-full"
                />
              </div>
            </div>

            {/* FVG */}
            <div>
              <div className="text-xs text-[#8b8fa8] mb-1">FVG</div>
              <div className="flex gap-2 flex-wrap items-center">
                <input
                  type="number"
                  placeholder="High"
                  value={smcZones.fvg?.high ?? ''}
                  onChange={(e) =>
                    setSMCZones({
                      fvg: {
                        high: parseFloat(e.target.value) || 0,
                        low: smcZones.fvg?.low ?? 0,
                        type: smcZones.fvg?.type ?? 'bullish',
                      },
                    })
                  }
                  style={{ width: 90 }}
                />
                <input
                  type="number"
                  placeholder="Low"
                  value={smcZones.fvg?.low ?? ''}
                  onChange={(e) =>
                    setSMCZones({
                      fvg: {
                        high: smcZones.fvg?.high ?? 0,
                        low: parseFloat(e.target.value) || 0,
                        type: smcZones.fvg?.type ?? 'bullish',
                      },
                    })
                  }
                  style={{ width: 90 }}
                />
                <button
                  className="btn text-xs"
                  onClick={() =>
                    setSMCZones({
                      fvg: smcZones.fvg
                        ? {
                            ...smcZones.fvg,
                            type: smcZones.fvg.type === 'bullish' ? 'bearish' : 'bullish',
                          }
                        : null,
                    })
                  }
                  style={{
                    background: (smcZones.fvg?.type ?? 'bullish') === 'bullish' ? '#00d09c22' : '#e24b4a22',
                    color: (smcZones.fvg?.type ?? 'bullish') === 'bullish' ? '#00d09c' : '#e24b4a',
                    border: `1px solid ${(smcZones.fvg?.type ?? 'bullish') === 'bullish' ? '#00d09c44' : '#e24b4a44'}`,
                    padding: '4px 10px',
                  }}
                >
                  {(smcZones.fvg?.type ?? 'bullish').toUpperCase()}
                </button>
              </div>
            </div>

            {/* BOS */}
            <div>
              <div className="text-xs text-[#8b8fa8] mb-1">BOS Level</div>
              <div className="flex gap-2 items-center">
                <input
                  type="number"
                  placeholder="Price"
                  value={smcZones.bos?.level ?? ''}
                  onChange={(e) =>
                    setSMCZones({
                      bos: {
                        level: parseFloat(e.target.value) || 0,
                        type: smcZones.bos?.type ?? 'bullish',
                        tf: smcZones.bos?.tf ?? '4H',
                      },
                    })
                  }
                  style={{ width: 110 }}
                />
                <button
                  className="btn text-xs"
                  onClick={() =>
                    setSMCZones({
                      bos: smcZones.bos
                        ? {
                            ...smcZones.bos,
                            type: smcZones.bos.type === 'bullish' ? 'bearish' : 'bullish',
                          }
                        : null,
                    })
                  }
                  style={{
                    background: (smcZones.bos?.type ?? 'bullish') === 'bullish' ? '#00d09c22' : '#e24b4a22',
                    color: (smcZones.bos?.type ?? 'bullish') === 'bullish' ? '#00d09c' : '#e24b4a',
                    border: `1px solid ${(smcZones.bos?.type ?? 'bullish') === 'bullish' ? '#00d09c44' : '#e24b4a44'}`,
                    padding: '4px 10px',
                  }}
                >
                  {(smcZones.bos?.type ?? 'bullish').toUpperCase()}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
