import type { VercelRequest, VercelResponse } from '@vercel/node';

// In-memory state (resets on cold start)
let state = {
  score: 0,
  bias: 'NEUTRAL',
  regime: 'transition',
  timestamp: Date.now(),
  semaphore: 'yellow',
};

export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST');

  if (req.method === 'POST') {
    const body = req.body as Partial<typeof state>;
    state = { ...state, ...body, timestamp: Date.now() };
    return res.json({ ok: true, state });
  }

  return res.json(state);
}
