import type { RiskCalcResult, RiskAlert } from '../types';

export function useRiskCalc(
  capital: number,
  leverage: number,
  maxLoss: number,
  price: number
): RiskCalcResult {
  const positionSizeUSD = capital * leverage;
  const positionSizeUnits = price > 0 ? positionSizeUSD / price : 0;

  // How much % price move causes maxLoss on the full leveraged position
  const slDistancePct = positionSizeUSD > 0 ? (maxLoss / positionSizeUSD) * 100 : 0;
  const slDistanceUSD = price * (slDistancePct / 100);

  const exposurePct = (positionSizeUSD / capital) * 100;
  const minRR = 2.5;

  const riskAlert: RiskAlert =
    leverage > 15
      ? 'EXTREME'
      : leverage > 10
        ? 'HIGH'
        : leverage > 5
          ? 'MODERATE'
          : 'LOW';

  return {
    positionSizeUSD,
    positionSizeUnits,
    slDistancePct,
    slDistanceUSD,
    exposurePct,
    minRR,
    riskAlert,
  };
}
