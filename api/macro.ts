import type { VercelRequest, VercelResponse } from '@vercel/node';

const CACHE_TTL = 60 * 60 * 1000; // 1 hour

let cache: { data: unknown; at: number } | null = null;

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function fetchFred(series: string, apiKey: string, limit = 13): Promise<number[]> {
  const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${series}&limit=${limit}&sort_order=desc&api_key=${apiKey}&file_type=json`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`FRED ${series} returned ${resp.status}`);
  const json = await resp.json();
  const obs: Array<{ value: string }> = json.observations ?? [];
  return obs
    .map((o) => parseFloat(o.value))
    .filter((v) => !isNaN(v));
}

async function fetchDXY(): Promise<{ price: number; chg1d: number } | null> {
  try {
    const url = 'https://query1.finance.yahoo.com/v8/finance/chart/DX-Y.NYB?interval=1d&range=5d';
    const resp = await fetch(url, { headers: { 'User-Agent': BROWSER_UA } });
    if (!resp.ok) return null;
    const json = await resp.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const closes: number[] = result.indicators?.quote?.[0]?.close ?? [];
    const validCloses = closes.filter((v: unknown) => v != null && !isNaN(v as number));
    if (validCloses.length < 2) return null;
    const last = validCloses[validCloses.length - 1];
    const prev = validCloses[validCloses.length - 2];
    return { price: last, chg1d: ((last - prev) / prev) * 100 };
  } catch {
    return null;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  if (cache && Date.now() - cache.at < CACHE_TTL) {
    return res.json({ ...cache.data, cached: true, cachedAt: cache.at });
  }

  const apiKey = process.env.FRED_API_KEY ?? '';

  if (!apiKey) {
    const staleData = cache
      ? { ...cache.data, cached: true, cachedAt: cache.at, stale: true }
      : {
          fedFunds: null,
          yield10y: null,
          yield2y: null,
          spread2y10y: null,
          cpiYoY: null,
          cpiPrev: null,
          cpiLast: null,
          dxy: null,
          oil: null,
          timestamp: Date.now(),
          error: 'FRED_API_KEY not configured',
        };
    return res.status(cache ? 200 : 503).json(staleData);
  }

  try {
    const [fedFundsArr, y10Arr, y2Arr, cpiArr, oilArr, dxy] = await Promise.all([
      fetchFred('FEDFUNDS', apiKey, 2),
      fetchFred('DGS10', apiKey, 3),
      fetchFred('DGS2', apiKey, 3),
      fetchFred('CPIAUCSL', apiKey, 14),
      fetchFred('DCOILWTICO', apiKey, 3),
      fetchDXY(),
    ]);

    const fedFunds = fedFundsArr[0] ?? null;
    const yield10y = y10Arr[0] ?? null;
    const yield2y = y2Arr[0] ?? null;
    const spread2y10y =
      yield10y != null && yield2y != null ? yield10y - yield2y : null;

    // CPI YoY = (lastCPI - cpi12MonthsAgo) / cpi12MonthsAgo * 100
    const cpiLast = cpiArr[0] ?? null;
    const cpiPrev = cpiArr[1] ?? null;
    const cpi12ago = cpiArr[12] ?? null;
    const cpiYoY =
      cpiLast != null && cpi12ago != null
        ? ((cpiLast - cpi12ago) / cpi12ago) * 100
        : null;

    const oil = oilArr[0] ?? null;

    const data = {
      fedFunds,
      yield10y,
      yield2y,
      spread2y10y,
      cpiYoY,
      cpiPrev,
      cpiLast,
      dxy,
      oil,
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
