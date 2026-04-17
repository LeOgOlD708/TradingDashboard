import type { VercelRequest, VercelResponse } from '@vercel/node';

const CACHE_TTL = 30 * 1000; // 30 seconds

let cache: { data: unknown; at: number } | null = null;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  if (cache && Date.now() - cache.at < CACHE_TTL) {
    return res.json({ ...cache.data, cached: true, cachedAt: cache.at });
  }

  try {
    const symbols = encodeURIComponent(JSON.stringify(['BTCUSDT', 'SOLUSDT', 'ETHUSDT']));
    const [tickerRes, btcFundRes, solFundRes, ethFundRes, btcOIRes, solOIRes, ethOIRes] =
      await Promise.all([
        fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${symbols}`),
        fetch('https://fapi.binance.com/fapi/v1/premiumIndex?symbol=BTCUSDT'),
        fetch('https://fapi.binance.com/fapi/v1/premiumIndex?symbol=SOLUSDT'),
        fetch('https://fapi.binance.com/fapi/v1/premiumIndex?symbol=ETHUSDT'),
        fetch('https://fapi.binance.com/fapi/v1/openInterest?symbol=BTCUSDT'),
        fetch('https://fapi.binance.com/fapi/v1/openInterest?symbol=SOLUSDT'),
        fetch('https://fapi.binance.com/fapi/v1/openInterest?symbol=ETHUSDT'),
      ]);

    const tickers: Array<{ symbol: string; lastPrice: string; priceChangePercent: string }> =
      await tickerRes.json();
    const [btcFund, solFund, ethFund, btcOI, solOI, ethOI] = await Promise.all([
      btcFundRes.json(),
      solFundRes.json(),
      ethFundRes.json(),
      btcOIRes.json(),
      solOIRes.json(),
      ethOIRes.json(),
    ]);

    const tickerMap: Record<string, { price: number; chg24h: number }> = {};
    for (const t of tickers) {
      tickerMap[t.symbol] = {
        price: parseFloat(t.lastPrice),
        chg24h: parseFloat(t.priceChangePercent),
      };
    }

    const data = {
      BTC: {
        price: tickerMap['BTCUSDT']?.price ?? 0,
        chg24h: tickerMap['BTCUSDT']?.chg24h ?? 0,
        fundingRate: parseFloat(btcFund.lastFundingRate ?? '0') * 100,
        openInterest: parseFloat(btcOI.openInterest ?? '0'),
      },
      SOL: {
        price: tickerMap['SOLUSDT']?.price ?? 0,
        chg24h: tickerMap['SOLUSDT']?.chg24h ?? 0,
        fundingRate: parseFloat(solFund.lastFundingRate ?? '0') * 100,
        openInterest: parseFloat(solOI.openInterest ?? '0'),
      },
      ETH: {
        price: tickerMap['ETHUSDT']?.price ?? 0,
        chg24h: tickerMap['ETHUSDT']?.chg24h ?? 0,
        fundingRate: parseFloat(ethFund.lastFundingRate ?? '0') * 100,
        openInterest: parseFloat(ethOI.openInterest ?? '0'),
      },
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
