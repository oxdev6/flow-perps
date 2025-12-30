import { useState, useEffect } from 'react';
import { usePrice } from '@/hooks/useContracts';
import { TOKEN_ADDRESSES } from '@/config/constants';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface PriceChartProps {
  token: 'FLOW' | 'ETH';
}

// Mock price history for chart (in production, fetch from API)
function generateMockPriceHistory(currentPrice: number, count: number = 24) {
  const data = [];
  const now = Date.now();
  
  for (let i = count - 1; i >= 0; i--) {
    const time = now - (i * 60 * 60 * 1000); // Hours ago
    // Generate slight variations around current price
    const variation = (Math.random() - 0.5) * 0.02; // ±1% variation
    const price = currentPrice * (1 + variation);
    
    data.push({
      time: new Date(time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      price: parseFloat(price.toFixed(2)),
    });
  }
  
  return data;
}

export default function PriceChart({ token }: PriceChartProps) {
  const tokenAddress = token === 'FLOW' ? TOKEN_ADDRESSES.FLOW : TOKEN_ADDRESSES.ETH;
  const { price, isLoading } = usePrice(tokenAddress);
  
  const [priceHistory, setPriceHistory] = useState<Array<{ time: string; price: number }>>([]);
  const [priceChange24h, setPriceChange24h] = useState(0);
  
  useEffect(() => {
    if (price) {
      const currentPrice = parseFloat(price);
      const history = generateMockPriceHistory(currentPrice, 24);
      setPriceHistory(history);
      
      // Calculate 24h change
      if (history.length >= 2) {
        const firstPrice = history[0].price;
        const lastPrice = history[history.length - 1].price;
        const change = ((lastPrice - firstPrice) / firstPrice) * 100;
        setPriceChange24h(change);
      }
    }
  }, [price]);
  
  const displayPrice = price ? parseFloat(price).toFixed(2) : '--';
  const changeColor = priceChange24h >= 0 ? 'text-green-400' : 'text-red-400';

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-2xl font-bold">{token}/USD</h2>
          <p className="text-gray-400 text-sm">
            {isLoading ? 'Loading...' : `$${displayPrice}`}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-400">24h Change</p>
          <p className={changeColor}>
            {priceChange24h >= 0 ? '+' : ''}{priceChange24h.toFixed(2)}%
          </p>
        </div>
      </div>
      
      {/* Price Chart */}
      <div className="h-64 w-full">
        {isLoading ? (
          <div className="h-full bg-gray-900 rounded-lg flex items-center justify-center border border-gray-700">
            <p className="text-gray-500">Loading price data...</p>
          </div>
        ) : priceHistory.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={priceHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="time" 
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
                domain={['auto', 'auto']}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff'
                }}
                labelStyle={{ color: '#9CA3AF' }}
              />
              <Line 
                type="monotone" 
                dataKey="price" 
                stroke={priceChange24h >= 0 ? "#10B981" : "#EF4444"}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full bg-gray-900 rounded-lg flex items-center justify-center border border-gray-700">
            <p className="text-gray-500">No price data available</p>
          </div>
        )}
      </div>
    </div>
  );
}
