import { useState } from 'react';
import TradingPanel from '../components/TradingPanel';
import PositionsTable from '../components/PositionsTable';
import PriceChart from '../components/PriceChart';
import WalletButton from '../components/WalletButton';

export default function Home() {
  const [selectedToken, setSelectedToken] = useState<'FLOW' | 'ETH'>('FLOW');
  const [isLong, setIsLong] = useState(true);

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            FlowPerps
          </h1>
          <nav className="flex gap-6 items-center">
            <a href="#" className="text-gray-300 hover:text-white">Trade</a>
            <a href="/lp" className="text-gray-300 hover:text-white">Liquidity</a>
            <WalletButton />
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Trading */}
          <div className="lg:col-span-1">
            <TradingPanel 
              selectedToken={selectedToken}
              setSelectedToken={setSelectedToken}
              isLong={isLong}
              setIsLong={setIsLong}
            />
          </div>

          {/* Center - Chart */}
          <div className="lg:col-span-2">
            <PriceChart token={selectedToken} />
            
            {/* Positions Table */}
            <div className="mt-6">
              <PositionsTable />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

