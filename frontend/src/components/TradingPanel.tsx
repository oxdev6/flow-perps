import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useOpenPosition, usePrice } from '@/hooks/useContracts';
import { useUSDCApproval } from '@/hooks/useApproval';
import { CONTRACT_ADDRESSES, TOKEN_ADDRESSES } from '@/config/constants';
import { parseUnits, formatUnits } from 'viem';
import toast from 'react-hot-toast';

interface TradingPanelProps {
  selectedToken: 'FLOW' | 'ETH';
  setSelectedToken: (token: 'FLOW' | 'ETH') => void;
  isLong: boolean;
  setIsLong: (isLong: boolean) => void;
}

export default function TradingPanel({ selectedToken, setSelectedToken, isLong, setIsLong }: TradingPanelProps) {
  const { address } = useAccount();
  const [leverage, setLeverage] = useState(2);
  const [positionSize, setPositionSize] = useState('');
  const [collateral, setCollateral] = useState('');
  const [entryPrice, setEntryPrice] = useState<string>('--');
  const [liqPrice, setLiqPrice] = useState<string>('--');
  
  const tokenAddress = selectedToken === 'FLOW' ? TOKEN_ADDRESSES.FLOW : TOKEN_ADDRESSES.ETH;
  const { price: currentPrice, isLoading: isLoadingPrice } = usePrice(tokenAddress);
  const { openPosition, isLoading, isConfirmed, hash } = useOpenPosition();
  
  // Check USDC approval for trading contract
  const { allowance, approve: approveUSDC, needsApproval, isLoading: isApproving, isConfirmed: approvalConfirmed } = useUSDCApproval(
    CONTRACT_ADDRESSES.PERP_TRADING
  );

  // Calculate entry price and liquidation price
  useEffect(() => {
    if (currentPrice) {
      setEntryPrice(parseFloat(currentPrice).toFixed(2));
      
      if (collateral && positionSize && leverage) {
        const collateralNum = parseFloat(collateral);
        const sizeNum = parseFloat(positionSize);
        const marginPercent = (collateralNum / sizeNum) * 100;
        const liquidationThreshold = 6; // 6% from PerpRisk
        
        if (isLong) {
          const liqPriceCalc = parseFloat(currentPrice) * (1 - (marginPercent - liquidationThreshold) / 100);
          setLiqPrice(liqPriceCalc.toFixed(2));
        } else {
          const liqPriceCalc = parseFloat(currentPrice) * (1 + (marginPercent - liquidationThreshold) / 100);
          setLiqPrice(liqPriceCalc.toFixed(2));
        }
      }
    }
  }, [currentPrice, collateral, positionSize, leverage, isLong]);

  const handleOpenPosition = async () => {
    if (!address) {
      toast.error('Please connect your wallet');
      return;
    }

    if (!positionSize || !collateral) {
      toast.error('Please enter position size and collateral');
      return;
    }

    if (!tokenAddress || tokenAddress === '0x0000000000000000000000000000000000000000') {
      toast.error('Token address not configured. Please set token addresses in config.');
      return;
    }

    // Check and request approval if needed
    if (needsApproval(collateral)) {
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
      const loadingToast = toast.loading('Opening position...');
      await openPosition(
        tokenAddress,
        isLong,
        positionSize,
        collateral,
        leverage
      );
      
      if (isConfirmed && hash) {
        toast.success('Position opened successfully!', { id: loadingToast });
        // Reset form
        setPositionSize('');
        setCollateral('');
      }
    } catch (error: any) {
      console.error('Error opening position:', error);
      toast.error(`Error: ${error.message || 'Failed to open position'}`);
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      {/* Long/Short Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setIsLong(true)}
          className={`flex-1 py-3 rounded-lg font-semibold transition ${
            isLong 
              ? 'bg-green-600 text-white' 
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          Long
        </button>
        <button
          onClick={() => setIsLong(false)}
          className={`flex-1 py-3 rounded-lg font-semibold transition ${
            !isLong 
              ? 'bg-red-600 text-white' 
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          Short
        </button>
      </div>

      {/* Token Selection */}
      <div className="mb-4">
        <label className="block text-sm text-gray-400 mb-2">Market</label>
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedToken('FLOW')}
            className={`flex-1 py-2 rounded-lg font-medium ${
              selectedToken === 'FLOW'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            FLOW
          </button>
          <button
            onClick={() => setSelectedToken('ETH')}
            className={`flex-1 py-2 rounded-lg font-medium ${
              selectedToken === 'ETH'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            ETH
          </button>
        </div>
      </div>

      {/* Leverage Slider */}
      <div className="mb-4">
        <label className="block text-sm text-gray-400 mb-2">
          Leverage: {leverage}x
        </label>
        <input
          type="range"
          min="1"
          max="5"
          value={leverage}
          onChange={(e) => setLeverage(Number(e.target.value))}
          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>1x</span>
          <span>5x</span>
        </div>
      </div>

      {/* Position Size */}
      <div className="mb-4">
        <label className="block text-sm text-gray-400 mb-2">Position Size (USD)</label>
        <input
          type="number"
          value={positionSize}
          onChange={(e) => setPositionSize(e.target.value)}
          placeholder="0.00"
          className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Collateral */}
      <div className="mb-6">
        <label className="block text-sm text-gray-400 mb-2">Collateral (USDC)</label>
        <input
          type="number"
          value={collateral}
          onChange={(e) => setCollateral(e.target.value)}
          placeholder="0.00"
          className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Trade Info */}
      <div className="bg-gray-700 rounded-lg p-4 mb-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">Entry Price</span>
          <span className="text-white">${entryPrice}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Liq. Price</span>
          <span className="text-red-400">${liqPrice}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Fees</span>
          <span className="text-white">0.1%</span>
        </div>
      </div>

      {/* Approval Status */}
      {collateral && needsApproval(collateral) && (
        <div className="mb-4 p-3 bg-yellow-900/30 border border-yellow-700 rounded-lg">
          <p className="text-sm text-yellow-400 mb-2">
            Approval required. You need to approve USDC before trading.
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

      {/* Open Position Button */}
      <button
        onClick={handleOpenPosition}
        disabled={isLoading || isApproving || !address || (collateral ? needsApproval(collateral) : false)}
        className={`w-full py-4 rounded-lg font-semibold text-lg transition ${
          isLong
            ? 'bg-green-600 hover:bg-green-700 disabled:bg-gray-600'
            : 'bg-red-600 hover:bg-red-700 disabled:bg-gray-600'
        } ${isLoading || isApproving ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isLoading ? 'Processing...' : isApproving ? 'Approving...' : `${isLong ? 'Long' : 'Short'} ${selectedToken}`}
      </button>
    </div>
  );
}
