// Contract addresses (update after deployment)
export const CONTRACT_ADDRESSES = {
  // Update these after deployment
  PERP_TRADING: process.env.NEXT_PUBLIC_PERP_TRADING_ADDRESS || '',
  PERP_VAULT: process.env.NEXT_PUBLIC_PERP_VAULT_ADDRESS || '',
  PERP_POSITIONS: process.env.NEXT_PUBLIC_PERP_POSITIONS_ADDRESS || '',
  ORACLE_ADAPTER: process.env.NEXT_PUBLIC_ORACLE_ADAPTER_ADDRESS || '',
  USDC: process.env.NEXT_PUBLIC_USDC_ADDRESS || '',
};

// Token addresses for trading
// Use 0x0 for native currency (FLOW native on Flow network)
// Or actual ERC20 token addresses if tokens are deployed
export const TOKEN_ADDRESSES = {
  FLOW: process.env.NEXT_PUBLIC_FLOW_ADDRESS || '0x0000000000000000000000000000000000000000', // Native FLOW
  ETH: process.env.NEXT_PUBLIC_ETH_ADDRESS || '0x0000000000000000000000000000000000000000', // Wrapped ETH or similar
};

// Flow EVM Network Config
export const FLOW_TESTNET = {
  id: 545,
  name: 'Flow Testnet',
  network: 'flow-testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'Flow',
    symbol: 'FLOW',
  },
  rpcUrls: {
    public: { http: ['https://testnet.evm.nodes.onflow.org'] },
    default: { http: ['https://testnet.evm.nodes.onflow.org'] },
  },
  blockExplorers: {
    default: { name: 'Flowscan Testnet', url: 'https://testnet.flowscan.org' },
  },
};

export const FLOW_MAINNET = {
  id: 747,
  name: 'Flow Mainnet',
  network: 'flow-mainnet',
  nativeCurrency: {
    decimals: 18,
    name: 'Flow',
    symbol: 'FLOW',
  },
  rpcUrls: {
    public: { http: ['https://mainnet.evm.nodes.onflow.org'] },
    default: { http: ['https://mainnet.evm.nodes.onflow.org'] },
  },
  blockExplorers: {
    default: { name: 'Flowscan', url: 'https://flowscan.org' },
  },
};

// Chainlink Price Feed Addresses (update with real addresses)
export const PRICE_FEEDS: Record<string, string> = {
  // Placeholder addresses - update with actual Chainlink aggregator addresses on Flow
  FLOW: process.env.NEXT_PUBLIC_FLOW_PRICE_FEED || '0x0000000000000000000000000000000000000000',
  ETH: process.env.NEXT_PUBLIC_ETH_PRICE_FEED || '0x0000000000000000000000000000000000000000',
};

