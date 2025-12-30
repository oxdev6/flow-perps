import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/config/constants';
import PerpTradingABI from '@/abis/PerpTrading.json';
import PerpVaultABI from '@/abis/PerpVault.json';
import PerpPositionsABI from '@/abis/PerpPositions.json';
import OracleAdapterABI from '@/abis/OracleAdapter.json';
import { parseUnits, formatUnits } from 'viem';

// Hook for trading
export function useOpenPosition() {
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = 
    useWaitForTransactionReceipt({ hash });

  const openPosition = async (
    indexToken: string,
    isLong: boolean,
    size: string,
    collateral: string,
    leverage: number
  ) => {
    if (!CONTRACT_ADDRESSES.PERP_TRADING) {
      throw new Error('Contract address not set');
    }

    // Convert to proper decimals (assuming 8 decimals for size, 6 for USDC)
    const sizeInWei = parseUnits(size, 8);
    const collateralInWei = parseUnits(collateral, 6);
    const leverageBps = BigInt(leverage * 100); // Convert to basis points

    return writeContract({
      address: CONTRACT_ADDRESSES.PERP_TRADING as `0x${string}`,
      abi: PerpTradingABI,
      functionName: 'openPosition',
      args: [
        indexToken as `0x${string}`,
        isLong,
        sizeInWei,
        collateralInWei,
        leverageBps,
      ],
    });
  };

  return {
    openPosition,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    isLoading: isPending || isConfirming,
  };
}

export function useClosePosition() {
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = 
    useWaitForTransactionReceipt({ hash });

  const closePosition = async (indexToken: string) => {
    if (!CONTRACT_ADDRESSES.PERP_TRADING) {
      throw new Error('Contract address not set');
    }

    return writeContract({
      address: CONTRACT_ADDRESSES.PERP_TRADING as `0x${string}`,
      abi: PerpTradingABI,
      functionName: 'closePosition',
      args: [indexToken as `0x${string}`],
    });
  };

  return {
    closePosition,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    isLoading: isPending || isConfirming,
  };
}

// Hook for positions
export function usePosition(trader: string | undefined, indexToken: string) {
  const { data, isLoading } = useReadContract({
    address: CONTRACT_ADDRESSES.PERP_POSITIONS as `0x${string}`,
    abi: PerpPositionsABI,
    functionName: 'getPosition',
    args: trader ? [trader as `0x${string}`, indexToken as `0x${string}`] : undefined,
    query: {
      enabled: !!trader && !!CONTRACT_ADDRESSES.PERP_POSITIONS,
    },
  });

  return {
    position: data,
    isLoading,
  };
}

// Hook for vault (LP)
export function useVault() {
  const { data: poolValue, isLoading: isLoadingPool } = useReadContract({
    address: CONTRACT_ADDRESSES.PERP_VAULT as `0x${string}`,
    abi: PerpVaultABI,
    functionName: 'getPoolValue',
    query: {
      enabled: !!CONTRACT_ADDRESSES.PERP_VAULT,
    },
  }) as { data: bigint | undefined; isLoading: boolean };

  return {
    poolValue: poolValue as bigint | undefined,
    isLoadingPool,
  };
}

export function useDepositUSDC() {
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = 
    useWaitForTransactionReceipt({ hash });

  const deposit = async (amount: string) => {
    if (!CONTRACT_ADDRESSES.PERP_VAULT) {
      throw new Error('Contract address not set');
    }

    const amountInWei = parseUnits(amount, 6); // USDC has 6 decimals

    return writeContract({
      address: CONTRACT_ADDRESSES.PERP_VAULT as `0x${string}`,
      abi: PerpVaultABI,
      functionName: 'depositUSDC',
      args: [amountInWei],
    });
  };

  return {
    deposit,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    isLoading: isPending || isConfirming,
  };
}

export function useWithdrawUSDC() {
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = 
    useWaitForTransactionReceipt({ hash });

  const withdraw = async (lpAmount: string) => {
    if (!CONTRACT_ADDRESSES.PERP_VAULT) {
      throw new Error('Contract address not set');
    }

    // LP tokens use 18 decimals typically
    const lpAmountInWei = parseUnits(lpAmount, 18);

    return writeContract({
      address: CONTRACT_ADDRESSES.PERP_VAULT as `0x${string}`,
      abi: PerpVaultABI,
      functionName: 'withdrawUSDC',
      args: [lpAmountInWei],
    });
  };

  return {
    withdraw,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    isLoading: isPending || isConfirming,
  };
}

// Hook for getting price from oracle
export function usePrice(token: string) {
  const { data, isLoading } = useReadContract({
    address: CONTRACT_ADDRESSES.ORACLE_ADAPTER as `0x${string}`,
    abi: OracleAdapterABI,
    functionName: 'getPrice',
    args: [token as `0x${string}`],
    query: {
      enabled: !!CONTRACT_ADDRESSES.ORACLE_ADAPTER && !!token,
    },
  }) as { data: [bigint, bigint] | undefined; isLoading: boolean };

  return {
    price: data ? formatUnits(data[0], 8) : null,
    timestamp: data ? Number(data[1]) : null,
    isLoading,
  };
}

