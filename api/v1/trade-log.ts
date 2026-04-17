import type { VercelRequest, VercelResponse } from '@vercel/node';

interface TradeEntry {
  id: string;
  timestamp: number;
  asset: string;
  direction: string;
  entry: number;
  sl: number;
  tp: number;
  size: number;
  notes: string;
}

// In-memory store (resets on cold start)
const trades: TradeEntry[] = [];

export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    return res.json({ trades, count: trades.length });
  }

  if (req.method === 'POST') {
    const body = req.body as Omit<TradeEntry, 'id' | 'timestamp'>;
    const entry: TradeEntry = {
      id: `trade_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      asset: body.asset,
      direction: body.direction,
      entry: body.entry,
      sl: body.sl,
      tp: body.tp,
      size: body.size,
      notes: body.notes ?? '',
    };
    trades.unshift(entry);
    return res.status(201).json(entry);
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
