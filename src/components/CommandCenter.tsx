import React from 'react';
import type { MarketScoreResult } from '../types';
import { semaphoreColor, semaphoreLabel, colorForScore } from '../lib/utils';

interface CommandCenterProps {
  marketScore: MarketScoreResult;
  isLoading: boolean;
}

const COMPONENT_LABELS: Record<string, string> = {
  liquidity: 'Liquidity',
  technical: 'Technical',
  momentum: 'Momentum',
  macro: 'Macro',
  sentiment: 'Sentiment',
};

const COMPONENT_MAX: Record<string, number> = {
  liquidity: 2,
  technical: 2.5,
  momentum: 2,
  macro: 1.5,
  sentiment: 1,
};

function ScoreBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = ((value + max) / (max * 2)) * 100;
  const color =
    value > max * 0.3 ? '#00d09c' : value < -max * 0.3 ? '#e24b4a' : '#f5a623';

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-[#8b8fa8] w-20 shrink-0">{label}</span>
      <div
        className="relative flex-1 h-1.5 rounded-full"
        style={{ background: '#1e2130' }}
      >
        {/* Center line */}
        <div
          className="absolute top-0 bottom-0 w-px"
          style={{ left: '50%', background: '#1e2130' }}
        />
        <div
          className="absolute top-0 bottom-0 rounded-full"
          style={{
            left: value >= 0 ? '50%' : `${pct}%`,
            width: `${Math.abs(value / max) * 50}%`,
            background: color,
          }}
        />
      </div>
      <span className="font-mono text-xs w-10 text-right" style={{ color }}>
        {value >= 0 ? '+' : ''}
        {value.toFixed(1)}
      </span>
    </div>
  );
}

function MainScoreBar({ score }: { score: number }) {
  const pct = ((score + 10) / 20) * 100;

  return (
    <div className="mt-2">
      <div
        className="relative h-3 rounded-full overflow-hidden"
        style={{
          background: 'linear-gradient(to right, #e24b4a 0%, #e24b4a 30%, #f5a623 40%, #f5a623 60%, #00d09c 70%, #00d09c 100%)',
          opacity: 0.3,
        }}
      />
      <div
        className="relative h-3 rounded-full overflow-hidden -mt-3"
        style={{ background: 'transparent' }}
      >
        <div
          className="absolute top-0 bottom-0 w-0.5 rounded-full transition-all duration-500"
          style={{
            left: `calc(${pct}% - 1px)`,
            background: colorForScore(score),
            boxShadow: `0 0 6px ${colorForScore(score)}`,
          }}
        />
        {/* Track background */}
        <div
          className="absolute inset-0 rounded-full"
          style={{ background: '#1a1d27' }}
        />
        {/* Filled portion */}
        <div
          className="absolute top-0 bottom-0 rounded-full transition-all duration-500"
          style={{
            left: score >= 0 ? '50%' : `${pct}%`,
            width: `${Math.abs(score / 10) * 50}%`,
            background: colorForScore(score),
            opacity: 0.8,
          }}
        />
        {/* Center marker */}
        <div
          className="absolute top-0 bottom-0 w-px"
          style={{ left: '50%', background: '#1e2130', zIndex: 1 }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="font-mono text-xs" style={{ color: '#e24b4a' }}>-10</span>
        <span className="font-mono text-xs" style={{ color: '#8b8fa8' }}>0</span>
        <span className="font-mono text-xs" style={{ color: '#00d09c' }}>+10</span>
      </div>
    </div>
  );
}

export function CommandCenter({ marketScore, isLoading }: CommandCenterProps) {
  const sColor = semaphoreColor(marketScore.semaphore);
  const glowClass = `glow-${marketScore.semaphore === 'yellow' ? 'amber' : marketScore.semaphore}`;

  return (
    <div
      className="flex gap-4 p-4 rounded-lg"
      style={{
        background: '#12141a',
        border: '1px solid #1e2130',
        minHeight: 160,
      }}
    >
      {/* Left: Semaphore + Score */}
      <div className="flex flex-col justify-between" style={{ width: '38%' }}>
        <div className="flex items-center gap-4">
          {/* Semaphore dot */}
          <div
            className={`rounded-full shrink-0 ${isLoading ? '' : glowClass}`}
            style={{
              width: 48,
              height: 48,
              background: isLoading ? '#1e2130' : sColor,
            }}
          />
          <div>
            <div
              className="text-2xl font-bold tracking-wider"
              style={{ color: isLoading ? '#8b8fa8' : sColor }}
            >
              {isLoading ? '...' : semaphoreLabel(marketScore.semaphore)}
            </div>
            <div className="text-xs text-[#8b8fa8] mt-0.5">Market Regime</div>
          </div>
          <div className="ml-auto text-right">
            <div
              className="font-mono text-3xl font-bold"
              style={{ color: isLoading ? '#8b8fa8' : colorForScore(marketScore.score) }}
            >
              {isLoading
                ? '—'
                : `${marketScore.score >= 0 ? '+' : ''}${marketScore.score.toFixed(1)}`}
            </div>
            <div className="text-xs text-[#8b8fa8]">Score</div>
          </div>
        </div>

        <MainScoreBar score={isLoading ? 0 : marketScore.score} />
      </div>

      {/* Center: Narrative */}
      <div
        className="flex flex-col justify-center px-4"
        style={{
          width: '37%',
          borderLeft: '1px solid #1e2130',
          borderRight: '1px solid #1e2130',
        }}
      >
        <div className="text-xs text-[#8b8fa8] uppercase tracking-wider mb-2">
          Intelligence Narrative
        </div>
        <div
          className="text-sm leading-relaxed"
          style={{ color: isLoading ? '#8b8fa8' : '#e8eaf0' }}
        >
          {isLoading
            ? 'Analyzing market conditions...'
            : marketScore.narrative}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: isLoading ? '#8b8fa8' : sColor }}
          />
          <span className="text-xs" style={{ color: '#8b8fa8' }}>
            {isLoading ? 'Loading...' : `Bias: ${marketScore.bias}`}
          </span>
        </div>
      </div>

      {/* Right: Score breakdown */}
      <div className="flex flex-col justify-between" style={{ width: '25%' }}>
        <div className="text-xs text-[#8b8fa8] uppercase tracking-wider mb-2">
          Score Breakdown
        </div>
        <div className="flex flex-col gap-2 flex-1 justify-around">
          {Object.entries(marketScore.components).map(([key, val]) => (
            <ScoreBar
              key={key}
              label={COMPONENT_LABELS[key] ?? key}
              value={isLoading ? 0 : val}
              max={COMPONENT_MAX[key] ?? 2}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
