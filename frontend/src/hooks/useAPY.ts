import { useVault } from './useContracts';
import { useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/config/constants';
import PerpVaultABI from '@/abis/PerpVault.json';
import { formatUnits } from 'viem';

/**
 * Calculate APY based on fees collected and pool value
 */
export function useAPY() {
  const { poolValue, isLoadingPool } = useVault();
  
  const { data: totalFeesCollected, isLoading: isLoadingFees } = useReadContract({
    address: CONTRACT_ADDRESSES.PERP_VAULT as `0x${string}`,
    abi: PerpVaultABI,
    functionName: 'totalFeesCollected',
    query: {
      enabled: !!CONTRACT_ADDRESSES.PERP_VAULT,
    },
  }) as { data: bigint | undefined; isLoading: boolean };

  if (isLoadingPool || isLoadingFees || !poolValue || !totalFeesCollected) {
    return { apy: 0, isLoading: true };
  }

  // Simple APY calculation: (fees / pool value) * 100 * 365
  // This assumes fees are collected over time - for MVP we'll use a simple estimate
  const poolValueNum = parseFloat(formatUnits(poolValue as bigint, 6));
  const feesNum = parseFloat(formatUnits(totalFeesCollected, 6));
  
  // If no pool value, return 0
  if (poolValueNum === 0) {
    return { apy: 0, isLoading: false };
  }

  // Estimate annual APY based on current fee accumulation
  // This is a simplified calculation - in production, track fees over time
  const dailyFeeRate = feesNum / poolValueNum; // Assuming fees accumulated over some period
  const estimatedAPY = dailyFeeRate * 365 * 100; // Annualized percentage

  // Cap at reasonable values
  const apy = Math.min(Math.max(estimatedAPY, 0), 1000);

  return { apy: apy.toFixed(2), isLoading: false };
}

