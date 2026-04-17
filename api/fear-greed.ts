import type { VercelRequest, VercelResponse } from '@vercel/node';

const CACHE_TTL = 60 * 60 * 1000; // 1 hour

let cache: { data: unknown; at: number } | null = null;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  if (cache && Date.now() - cache.at < CACHE_TTL) {
    return res.json({ ...cache.data, cached: true, cachedAt: cache.at });
  }

  try {
    const resp = await fetch('https://api.alternative.me/fng/?limit=1');
    if (!resp.ok) throw new Error(`alternative.me returned ${resp.status}`);
    const json = await resp.json();
    const entry = json.data?.[0];
    if (!entry) throw new Error('No data from fear-greed API');

    const data = {
      value: parseInt(entry.value, 10),
      classification: entry.value_classification as string,
      timestamp: parseInt(entry.timestamp, 10) * 1000,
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
