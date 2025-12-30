import { useState } from 'react';
import { useAccount } from 'wagmi';
import { useVault, useDepositUSDC, useWithdrawUSDC } from '@/hooks/useContracts';
import { useUSDCApproval } from '@/hooks/useApproval';
import { useAPY } from '@/hooks/useAPY';
import { CONTRACT_ADDRESSES } from '@/config/constants';
import WalletButton from '@/components/WalletButton';
import { formatUnits } from 'viem';
import toast from 'react-hot-toast';

export default function LPPage() {
  const { address } = useAccount();
  const [isDeposit, setIsDeposit] = useState(true);
  const [amount, setAmount] = useState('');
  
  const { poolValue, isLoadingPool } = useVault();
  const { deposit, isLoading: isDepositing, isConfirmed: depositConfirmed } = useDepositUSDC();
  const { withdraw, isLoading: isWithdrawing, isConfirmed: withdrawConfirmed } = useWithdrawUSDC();
  const { apy, isLoading: isLoadingAPY } = useAPY();
  
  // Check USDC approval for vault
  const { allowance, approve: approveUSDC, needsApproval, isLoading: isApproving, isConfirmed: approvalConfirmed } = useUSDCApproval(
    CONTRACT_ADDRESSES.PERP_VAULT
  );

  const poolValueFormatted = poolValue ? formatUnits(poolValue as bigint, 6) : '0';

  const handleDeposit = async () => {
    if (!address) {
      toast.error('Please connect your wallet');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    // Check and request approval if needed
    if (needsApproval(amount)) {
      try {
        const loadingToast = toast.loading('Approving USDC...');
        await approveUSDC();
        if (!approvalConfirmed) {
          toast.error('Please wait for approval to complete', { id: loadingToast });
          return;
        }
        toast.success('USDC approved successfully!', { id: loadingToast });
      } catch (error: any) {
        console.error('Error approving USDC:', error);
        toast.error(`Error: ${error.message || 'Failed to approve USDC'}`);
        return;
      }
    }

    try {
      const loadingToast = toast.loading('Depositing USDC...');
      await deposit(amount);
      if (depositConfirmed) {
        toast.success('Deposit successful!', { id: loadingToast });
        setAmount('');
      }
    } catch (error: any) {
      console.error('Error depositing:', error);
      toast.error(`Error: ${error.message || 'Failed to deposit'}`);
    }
  };

  const handleWithdraw = async () => {
    if (!address) {
      toast.error('Please connect your wallet');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid LP token amount');
      return;
    }

    try {
      const loadingToast = toast.loading('Withdrawing USDC...');
      await withdraw(amount);
      if (withdrawConfirmed) {
        toast.success('Withdrawal successful!', { id: loadingToast });
        setAmount('');
      }
    } catch (error: any) {
      console.error('Error withdrawing:', error);
      toast.error(`Error: ${error.message || 'Failed to withdraw'}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            FlowPerps
          </h1>
          <nav className="flex gap-6 items-center">
            <a href="/" className="text-gray-300 hover:text-white">Trade</a>
            <a href="/lp" className="text-white font-semibold">Liquidity</a>
            <WalletButton />
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold mb-2">Liquidity Pool</h2>
        <p className="text-gray-400 mb-8">
          Deposit USDC to earn trading fees and funding payments
        </p>

        {/* Pool Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <p className="text-gray-400 text-sm mb-2">Total Value Locked</p>
            <p className="text-2xl font-bold">
              {isLoadingPool ? '...' : `$${parseFloat(poolValueFormatted).toLocaleString()}`}
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <p className="text-gray-400 text-sm mb-2">APY</p>
            <p className="text-2xl font-bold text-green-400">
              {isLoadingAPY ? '...' : `${apy}%`}
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <p className="text-gray-400 text-sm mb-2">Your Deposit</p>
            <p className="text-2xl font-bold">$--</p>
          </div>
        </div>

        {/* Deposit/Withdraw */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => setIsDeposit(true)}
              className={`px-6 py-2 rounded-lg font-semibold transition ${
                isDeposit
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Deposit
            </button>
            <button
              onClick={() => setIsDeposit(false)}
              className={`px-6 py-2 rounded-lg font-semibold transition ${
                !isDeposit
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Withdraw
            </button>
          </div>

          <div className="mb-4">
            <label className="block text-sm text-gray-400 mb-2">
              Amount ({isDeposit ? 'USDC' : 'LP Tokens'})
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Approval Status for Deposit */}
          {isDeposit && amount && needsApproval(amount) && (
            <div className="mb-4 p-3 bg-yellow-900/30 border border-yellow-700 rounded-lg">
              <p className="text-sm text-yellow-400 mb-2">
                Approval required. You need to approve USDC before depositing.
              </p>
              <button
                onClick={() => approveUSDC()}
                disabled={isApproving}
                className="w-full py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg font-medium disabled:opacity-50"
              >
                {isApproving ? 'Approving...' : 'Approve USDC'}
              </button>
            </div>
          )}

          <button
            onClick={isDeposit ? handleDeposit : handleWithdraw}
            disabled={isDepositing || isWithdrawing || isApproving || !address || (isDeposit && amount ? needsApproval(amount) : false)}
            className={`w-full py-4 rounded-lg font-semibold text-lg transition ${
              isDepositing || isWithdrawing || isApproving || !address || (isDeposit && amount ? needsApproval(amount) : false)
                ? 'bg-gray-600 opacity-50 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isDepositing ? 'Depositing...' : isWithdrawing ? 'Withdrawing...' : isApproving ? 'Approving...' : isDeposit ? 'Deposit USDC' : 'Withdraw USDC'}
          </button>
        </div>

        {/* Pool Composition */}
        <div className="mt-8 bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-xl font-semibold mb-4">Pool Composition</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span>USDC</span>
              <span className="font-semibold">100%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">FLOW</span>
              <span className="font-semibold text-gray-500">0%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">ETH</span>
              <span className="font-semibold text-gray-500">0%</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
