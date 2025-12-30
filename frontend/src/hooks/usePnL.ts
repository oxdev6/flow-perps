import { usePrice } from './useContracts';
import { formatUnits, parseUnits } from 'viem';

interface Position {
  size: bigint;
  collateral: bigint;
  entryPrice: bigint;
  isLong: boolean;
  indexToken: string;
}

/**
 * Calculate PnL for a position
 */
export function calculatePnL(position: Position, currentPrice: string | null): {
  pnl: number;
  pnlPercent: number;
  marginRatio: number;
} {
  if (!currentPrice || !position.size || !position.entryPrice) {
    return { pnl: 0, pnlPercent: 0, marginRatio: 0 };
  }

  const entryPriceNum = parseFloat(formatUnits(position.entryPrice, 8));
  const currentPriceNum = parseFloat(currentPrice);
  const sizeNum = parseFloat(formatUnits(position.size, 8));
  const collateralNum = parseFloat(formatUnits(position.collateral, 6));

  let pnl: number;
  if (position.isLong) {
    pnl = sizeNum * ((currentPriceNum - entryPriceNum) / entryPriceNum);
  } else {
    pnl = sizeNum * ((entryPriceNum - currentPriceNum) / entryPriceNum);
  }

  const totalValue = collateralNum + pnl;
  const marginRatio = (totalValue / sizeNum) * 100;
  const pnlPercent = (pnl / collateralNum) * 100;

  return {
    pnl,
    pnlPercent,
    marginRatio,
  };
}

/**
 * Hook to get PnL for a position
 */
export function usePositionPnL(position: Position | null) {
  const { price: currentPrice } = usePrice(position?.indexToken || '');

  if (!position || !currentPrice) {
    return { pnl: 0, pnlPercent: 0, marginRatio: 0, isLoading: true };
  }

  const { pnl, pnlPercent, marginRatio } = calculatePnL(position, currentPrice);

  return {
    pnl,
    pnlPercent,
    marginRatio,
    isLoading: false,
  };
}

