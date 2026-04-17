import type { VercelRequest, VercelResponse } from '@vercel/node';

const CACHE_SHORT = 30 * 1000; // 30s for 15m
const CACHE_LONG = 60 * 1000;  // 60s for 1h+

const cacheMap = new Map<string, { data: unknown; at: number }>();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  const { symbol = 'BTCUSDT', interval = '1h', limit = '200' } = req.query as Record<string, string>;
  const cacheKey = `${symbol}-${interval}-${limit}`;
  const ttl = interval === '15m' ? CACHE_SHORT : CACHE_LONG;
  const cached = cacheMap.get(cacheKey);

  if (cached && Date.now() - cached.at < ttl) {
    return res.json({ candles: cached.data, cached: true, cachedAt: cached.at });
  }

  try {
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Binance returned ${resp.status}`);

    const raw: Array<[number, string, string, string, string, string, ...unknown[]]> =
      await resp.json();

    const candles = raw.map((k) => ({
      time: k[0],
      open: parseFloat(k[1]),
      high: parseFloat(k[2]),
      low: parseFloat(k[3]),
      close: parseFloat(k[4]),
      volume: parseFloat(k[5]),
    }));

    cacheMap.set(cacheKey, { data: candles, at: Date.now() });
    return res.json({ candles, cached: false, cachedAt: Date.now() });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    if (cached) {
      return res.json({ candles: cached.data, cached: true, cachedAt: cached.at, stale: true });
    }
    return res.status(500).json({ error: msg });
  }
}
