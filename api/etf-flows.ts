import type { VercelRequest, VercelResponse } from '@vercel/node';

const CACHE_TTL = 60 * 60 * 1000; // 1 hour
const TICKERS = ['IBIT', 'FBTC', 'GBTC', 'ARKB', 'BITB'] as const;
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

let cache: { data: unknown; at: number } | null = null;

async function fetchETF(ticker: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=5d`;
  const resp = await fetch(url, { headers: { 'User-Agent': BROWSER_UA } });
  if (!resp.ok) throw new Error(`Yahoo Finance ${ticker} returned ${resp.status}`);
  const json = await resp.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(`No data for ${ticker}`);

  const closes: number[] = result.indicators?.quote?.[0]?.close ?? [];
  const volumes: number[] = result.indicators?.quote?.[0]?.volume ?? [];

  const validIdx = closes.reduce<number[]>((acc, v, i) => {
    if (v != null && !isNaN(v)) acc.push(i);
    return acc;
  }, []);

  if (validIdx.length < 2) throw new Error(`Insufficient data for ${ticker}`);

  const lastIdx = validIdx[validIdx.length - 1];
  const prevIdx = validIdx[validIdx.length - 2];
  const price = closes[lastIdx];
  const prev = closes[prevIdx];
  const volume = volumes[lastIdx] ?? 0;
  const chg1d = ((price - prev) / prev) * 100;
  const flowProxy = (price - prev) * volume; // price move × volume = rough flow proxy

  return { price, chg1d, volume, flowProxy };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  if (cache && Date.now() - cache.at < CACHE_TTL) {
    return res.json({ ...cache.data, cached: true, cachedAt: cache.at });
  }

  try {
    const results = await Promise.allSettled(TICKERS.map(fetchETF));

    const tickerData: Record<string, unknown> = {};
    let net24h = 0;

    TICKERS.forEach((ticker, i) => {
      const r = results[i];
      if (r.status === 'fulfilled') {
        tickerData[ticker] = r.value;
        net24h += r.value.flowProxy * (r.value.chg1d >= 0 ? 1 : -1);
      } else {
        tickerData[ticker] = { price: null, chg1d: null, volume: null, flowProxy: null };
      }
    });

    const signal =
      net24h > 1_000_000
        ? 'accumulation'
        : net24h < -1_000_000
          ? 'distribution'
          : 'neutral';

    const data = {
      tickers: tickerData,
      net24h,
      net7d: net24h, // simplified: same window for now
      signal,
      timestamp: Date.now(),
    };

    cache = { data, at: Date.now() };
    return res.json({ ...data, cached: false, cachedAt: cache.at });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    if (cache) {
      return res.json({ ...cache.data, cached: true, cachedAt: cache.at, stale: true });
    }
    return res.status(500).json({ error: msg });
  }
}
