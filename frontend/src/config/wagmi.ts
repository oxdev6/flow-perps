import { createConfig, http } from 'wagmi';
import { injected, metaMask } from 'wagmi/connectors';
import { FLOW_TESTNET } from './constants';

// Custom Flow chain config
const flowTestnet = {
  id: FLOW_TESTNET.id,
  name: FLOW_TESTNET.name,
  nativeCurrency: FLOW_TESTNET.nativeCurrency,
  rpcUrls: {
    default: {
      http: FLOW_TESTNET.rpcUrls.default.http,
    },
    public: {
      http: FLOW_TESTNET.rpcUrls.public.http,
    },
  },
  blockExplorers: FLOW_TESTNET.blockExplorers,
} as const;

export const config = createConfig({
  chains: [flowTestnet],
  connectors: [
    injected(),
    metaMask(),
  ],
  transports: {
    [flowTestnet.id]: http(),
  },
});

