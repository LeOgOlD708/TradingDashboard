// ─── FOMC Dates ──────────────────────────────────────────────────────────

export const FOMC_DATES_2025_2026 = [
  '2025-03-18',
  '2025-05-07',
  '2025-06-18',
  '2025-07-30',
  '2025-09-17',
  '2025-10-29',
  '2025-12-10',
  '2026-01-28',
  '2026-03-18',
  '2026-04-29',
  '2026-06-17',
  '2026-07-29',
  '2026-09-16',
  '2026-10-28',
  '2026-12-09',
];

export function nextFOMC(): { date: string; daysUntil: number } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const dateStr of FOMC_DATES_2025_2026) {
    const fomcDate = new Date(dateStr);
    fomcDate.setHours(0, 0, 0, 0);
    if (fomcDate >= today) {
      const diff = Math.round((fomcDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return { date: dateStr, daysUntil: diff };
    }
  }

  return { date: 'N/A', daysUntil: -1 };
}

// ─── Number Formatters ────────────────────────────────────────────────────

export function formatPrice(value: number | null | undefined, decimals = 2): string {
  if (value == null) return '—';
  if (value >= 10000) return value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  if (value >= 1000) return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return value.toFixed(decimals);
}

export function formatPct(value: number | null | undefined, decimals = 2): string {
  if (value == null) return '—';
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

export function formatPctNoSign(value: number | null | undefined, decimals = 2): string {
  if (value == null) return '—';
  return `${value.toFixed(decimals)}%`;
}

export function formatUSD(value: number | null | undefined, decimals = 2): string {
  if (value == null) return '—';
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export function formatCompact(value: number | null | undefined): string {
  if (value == null) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(2)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

export function formatNumber(value: number | null | undefined, decimals = 4): string {
  if (value == null) return '—';
  return value.toFixed(decimals);
}

// ─── Color Helpers ────────────────────────────────────────────────────────

export function colorForChange(value: number | null): string {
  if (value == null) return 'text-text-muted';
  if (value > 0) return 'text-[#00d09c]';
  if (value < 0) return 'text-[#e24b4a]';
  return 'text-text-muted';
}

export function colorForScore(score: number): string {
  if (score > 3) return '#00d09c';
  if (score < -3) return '#e24b4a';
  return '#f5a623';
}

export function semaphoreColor(semaphore: 'green' | 'red' | 'yellow'): string {
  if (semaphore === 'green') return '#00d09c';
  if (semaphore === 'red') return '#e24b4a';
  return '#f5a623';
}

export function semaphoreLabel(semaphore: 'green' | 'red' | 'yellow'): string {
  if (semaphore === 'green') return 'RISK ON';
  if (semaphore === 'red') return 'RISK OFF';
  return 'TRANSITION';
}

// ─── Time Helpers ─────────────────────────────────────────────────────────

export function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ago`;
}

// ─── Misc ─────────────────────────────────────────────────────────────────

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function symbolForAsset(asset: 'BTC' | 'SOL' | 'ETH'): string {
  return `${asset}USDT`;
}

export function assetLabel(asset: 'BTC' | 'SOL' | 'ETH'): string {
  return `${asset}/USDT`;
}

export function trendColor(trend: 'bullish' | 'bearish' | 'ranging'): string {
  if (trend === 'bullish') return '#00d09c';
  if (trend === 'bearish') return '#e24b4a';
  return '#f5a623';
}

export function trendLabel(trend: 'bullish' | 'bearish' | 'ranging'): string {
  if (trend === 'bullish') return 'Bullish';
  if (trend === 'bearish') return 'Bearish';
  return 'Ranging';
}
