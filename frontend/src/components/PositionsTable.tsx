import { useAccount } from 'wagmi';
import { usePosition, useClosePosition, usePrice } from '@/hooks/useContracts';
import { TOKEN_ADDRESSES } from '@/config/constants';
import { calculatePnL } from '@/hooks/usePnL';
import { formatUnits } from 'viem';
import toast from 'react-hot-toast';

interface Position {
  market: string;
  type: string;
  size: string;
  collateral: string;
  entryPrice: string;
  markPrice: string;
  pnl: string;
  pnlPercent?: string;
  marginRatio?: string;
  indexToken: string;
}

export default function PositionsTable() {
  const { address } = useAccount();
  const { position: flowPosition, isLoading: flowLoading } = usePosition(
    address,
    TOKEN_ADDRESSES.FLOW
  );
  const { position: ethPosition, isLoading: ethLoading } = usePosition(
    address,
    TOKEN_ADDRESSES.ETH
  );
  const { closePosition, isLoading: isClosing } = useClosePosition();
  
  // Get current prices for PnL calculation
  const { price: flowPrice } = usePrice(TOKEN_ADDRESSES.FLOW);
  const { price: ethPrice } = usePrice(TOKEN_ADDRESSES.ETH);

  const positions: Position[] = [];
  
  if (flowPosition && (flowPosition as any).isOpen) {
    const fp = flowPosition as any;
    const pnlData = flowPrice ? calculatePnL({
      size: fp.size,
      collateral: fp.collateral,
      entryPrice: fp.entryPrice,
      isLong: fp.isLong,
      indexToken: TOKEN_ADDRESSES.FLOW,
    }, flowPrice) : { pnl: 0, pnlPercent: 0, marginRatio: 0 };
    
    positions.push({
      market: 'FLOW',
      type: fp.isLong ? 'Long' : 'Short',
      size: formatUnits(fp.size, 8),
      collateral: formatUnits(fp.collateral, 6),
      entryPrice: formatUnits(fp.entryPrice, 8),
      markPrice: flowPrice || '--',
      pnl: pnlData.pnl.toFixed(2),
      pnlPercent: pnlData.pnlPercent.toFixed(2),
      marginRatio: pnlData.marginRatio.toFixed(2),
      indexToken: TOKEN_ADDRESSES.FLOW,
    });
  }
  
  if (ethPosition && (ethPosition as any).isOpen) {
    const ep = ethPosition as any;
    const pnlData = ethPrice ? calculatePnL({
      size: ep.size,
      collateral: ep.collateral,
      entryPrice: ep.entryPrice,
      isLong: ep.isLong,
      indexToken: TOKEN_ADDRESSES.ETH,
    }, ethPrice) : { pnl: 0, pnlPercent: 0, marginRatio: 0 };
    
    positions.push({
      market: 'ETH',
      type: ep.isLong ? 'Long' : 'Short',
      size: formatUnits(ep.size, 8),
      collateral: formatUnits(ep.collateral, 6),
      entryPrice: formatUnits(ep.entryPrice, 8),
      markPrice: ethPrice || '--',
      pnl: pnlData.pnl.toFixed(2),
      pnlPercent: pnlData.pnlPercent.toFixed(2),
      marginRatio: pnlData.marginRatio.toFixed(2),
      indexToken: TOKEN_ADDRESSES.ETH,
    });
  }

  const handleClose = async (indexToken: string) => {
    if (!address) {
      toast.error('Please connect your wallet');
      return;
    }

    try {
      const loadingToast = toast.loading('Closing position...');
      await closePosition(indexToken);
      toast.success('Position closed successfully!', { id: loadingToast });
    } catch (error: any) {
      console.error('Error closing position:', error);
      toast.error(`Error: ${error.message || 'Failed to close position'}`);
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-xl font-semibold mb-4">Open Positions</h2>
      
      {!address ? (
        <div className="text-center py-8 text-gray-400">
          Connect your wallet to view positions
        </div>
      ) : flowLoading || ethLoading ? (
        <div className="text-center py-8 text-gray-400">
          Loading positions...
        </div>
      ) : positions.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          No open positions
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-gray-400 border-b border-gray-700">
                <th className="pb-3">Market</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">Size</th>
                <th className="pb-3">Collateral</th>
                <th className="pb-3">Entry Price</th>
                <th className="pb-3">Mark Price</th>
                <th className="pb-3">PnL</th>
                <th className="pb-3">PnL %</th>
                <th className="pb-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((pos, i) => (
                <tr key={i} className="border-b border-gray-700">
                  <td className="py-3">{pos.market}</td>
                  <td className={pos.type === 'Long' ? 'text-green-400' : 'text-red-400'}>
                    {pos.type}
                  </td>
                  <td>${pos.size}</td>
                  <td>${pos.collateral}</td>
                  <td>${pos.entryPrice}</td>
                  <td>${pos.markPrice}</td>
                  <td className={pos.pnl && parseFloat(pos.pnl) >= 0 ? 'text-green-400' : 'text-red-400'}>
                    ${pos.pnl}
                  </td>
                  <td className={pos.pnlPercent && parseFloat(pos.pnlPercent) >= 0 ? 'text-green-400' : 'text-red-400'}>
                    {pos.pnlPercent ? `${pos.pnlPercent}%` : '--'}
                  </td>
                  <td>
                    <button
                      onClick={() => handleClose(pos.indexToken)}
                      disabled={isClosing}
                      className="text-blue-400 hover:text-blue-300 disabled:opacity-50"
                    >
                      {isClosing ? 'Closing...' : 'Close'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
