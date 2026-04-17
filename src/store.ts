import { create } from 'zustand';
import type { Asset, Timeframe, SMCZones } from './types';

interface RiskParams {
  capital: number;
  leverage: number;
  maxLoss: number;
  asset: Asset;
}

interface DashboardState {
  riskParams: RiskParams;
  smcZones: SMCZones;
  selectedTF: Timeframe;

  setRiskParams: (p: Partial<RiskParams>) => void;
  setSMCZones: (z: Partial<SMCZones>) => void;
  setSelectedTF: (tf: Timeframe) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  riskParams: {
    capital: 500,
    leverage: 12,
    maxLoss: 8,
    asset: 'BTC',
  },

  smcZones: {
    supplyOB: null,
    demandOB: null,
    bsl: null,
    ssl: null,
    fvg: null,
    bos: null,
    choch: null,
    lastSwingHigh: null,
    lastSwingLow: null,
  },

  selectedTF: '1h',

  setRiskParams: (p) =>
    set((state) => ({
      riskParams: { ...state.riskParams, ...p },
    })),

  setSMCZones: (z) =>
    set((state) => ({
      smcZones: { ...state.smcZones, ...z },
    })),

  setSelectedTF: (tf) => set({ selectedTF: tf }),
}));
