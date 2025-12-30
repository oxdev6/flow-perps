import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/config/constants';
import { parseUnits, maxUint256 } from 'viem';

// Standard ERC20 ABI for approve and allowance
const ERC20_ABI = [
  {
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    name: 'approve',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function'
  },
  {
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    name: 'allowance',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function'
  }
] as const;

/**
 * Hook to check and manage USDC token approval
 */
export function useUSDCApproval(spender: string | undefined) {
  const { address } = useAccount();
  const { data: allowance, refetch } = useReadContract({
    address: CONTRACT_ADDRESSES.USDC as `0x${string}`,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: address && spender ? [address as `0x${string}`, spender as `0x${string}`] : undefined,
    query: {
      enabled: !!address && !!spender && !!CONTRACT_ADDRESSES.USDC,
    },
  });

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = 
    useWaitForTransactionReceipt({ hash });

  const approve = async (amount?: string) => {
    if (!spender || !CONTRACT_ADDRESSES.USDC) {
      throw new Error('Spender or USDC address not set');
    }

    const approveAmount = amount 
      ? parseUnits(amount, 6) 
      : maxUint256; // Approve max by default

    const result = await writeContract({
      address: CONTRACT_ADDRESSES.USDC as `0x${string}`,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [spender as `0x${string}`, approveAmount],
    });

    // Refetch allowance after approval
    if (isConfirmed) {
      refetch();
    }

    return result;
  };

  return {
    allowance: allowance as bigint | undefined,
    approve,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    isLoading: isPending || isConfirming,
    needsApproval: (amount: string) => {
      if (!allowance) return true;
      const amountBN = parseUnits(amount, 6);
      return allowance < amountBN;
    },
    refetch,
  };
}

