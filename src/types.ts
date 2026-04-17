// ─── Core Data Types ───────────────────────────────────────────────────────

export type Asset = 'BTC' | 'SOL' | 'ETH';
export type Timeframe = '15m' | '1h' | '4h' | '1d';
export type Direction = 'bullish' | 'bearish';
export type Semaphore = 'green' | 'red' | 'yellow';
export type Regime = 'risk-on' | 'risk-off' | 'transition';

// ─── OHLCV ────────────────────────────────────────────────────────────────

export interface OHLCV {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// ─── Crypto Data ─────────────────────────────────────────────────────────

export interface AssetData {
  price: number;
  chg24h: number;
  fundingRate: number;
  openInterest: number;
}

export interface CryptoData {
  BTC: AssetData;
  SOL: AssetData;
  ETH: AssetData;
  timestamp: number;
}

// ─── Macro Data ──────────────────────────────────────────────────────────

export interface MacroData {
  fedFunds: number | null;
  yield10y: number | null;
  yield2y: number | null;
  spread2y10y: number | null;
  cpiYoY: number | null;
  cpiPrev: number | null;
  cpiLast: number | null;
  dxy: { price: number; chg1d: number } | null;
  oil: number | null;
  timestamp: number;
}

// ─── Fear & Greed ─────────────────────────────────────────────────────────

export interface FearGreedData {
  value: number;
  classification: string;
  timestamp: number;
}

// ─── ETF Flows ────────────────────────────────────────────────────────────

export interface ETFTicker {
  price: number;
  chg1d: number;
  volume: number;
  flowProxy: number;
}

export interface ETFFlowsData {
  tickers: {
    IBIT: ETFTicker;
    FBTC: ETFTicker;
    GBTC: ETFTicker;
    ARKB: ETFTicker;
    BITB: ETFTicker;
  };
  net24h: number;
  net7d: number;
  signal: 'accumulation' | 'distribution' | 'neutral';
  timestamp: number;
}

// ─── SMC Zones ────────────────────────────────────────────────────────────

export interface OrderBlock {
  high: number;
  low: number;
  strength: number; // 1–5
  source: 'manual' | 'algo';
}

export interface FVG {
  high: number;
  low: number;
  type: Direction;
}

export interface BOSLevel {
  type: Direction;
  level: number;
  tf: string;
}

export interface SMCZones {
  supplyOB: OrderBlock | null;
  demandOB: OrderBlock | null;
  bsl: number | null;
  ssl: number | null;
  fvg: FVG | null;
  bos: BOSLevel | null;
  choch: BOSLevel | null;
  lastSwingHigh: number | null;
  lastSwingLow: number | null;
}

// ─── SMC Algo Output ──────────────────────────────────────────────────────

export interface SMCStructure {
  trend: 'bullish' | 'bearish' | 'ranging';
  lastBOS: BOSLevel | null;
  lastCHoCH: BOSLevel | null;
  supplyOB: OrderBlock | null;
  demandOB: OrderBlock | null;
  bsl: number | null;
  ssl: number | null;
  fvg: FVG | null;
  lastSwingHigh: number | null;
  lastSwingLow: number | null;
  ema200: number | null;
}

export interface SMCAlgoResult {
  '1d': SMCStructure;
  '4h': SMCStructure;
  '1h': SMCStructure;
  '15m': SMCStructure;
  isLoading: boolean;
  error: string | null;
}

// ─── Market Score ────────────────────────────────────────────────────────

export interface ScoreComponents {
  liquidity: number;
  technical: number;
  momentum: number;
  macro: number;
  sentiment: number;
}

export interface MarketScoreResult {
  score: number;
  components: ScoreComponents;
  semaphore: Semaphore;
  regime: Regime;
  narrative: string;
  bias: string;
  timestamp: number;
}

// ─── Risk Calc ────────────────────────────────────────────────────────────

export type RiskAlert = 'EXTREME' | 'HIGH' | 'MODERATE' | 'LOW';

export interface RiskCalcResult {
  positionSizeUSD: number;
  positionSizeUnits: number;
  slDistancePct: number;
  slDistanceUSD: number;
  exposurePct: number;
  minRR: number;
  riskAlert: RiskAlert;
}

// ─── Trade Log ────────────────────────────────────────────────────────────

export interface TradeEntry {
  id: string;
  timestamp: number;
  asset: Asset;
  direction: Direction;
  entry: number;
  sl: number;
  tp: number;
  size: number;
  notes: string;
}

// ─── API Response wrapper ─────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  cached: boolean;
  cachedAt: number;
  stale?: boolean;
}
