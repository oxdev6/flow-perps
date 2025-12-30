# FlowPerps - Perpetual Trading Protocol for Flow

A GMX-inspired oracle-based perpetual trading protocol, specifically adapted for Flow's low-fee, high-throughput EVM environment.

## Overview

FlowPerps implements a proven perpetual trading model with conservative risk parameters, designed to bring professional DeFi infrastructure to the Flow ecosystem.

### Key Features

- **Single Liquidity Pool Model**: One pool acts as counterparty to all traders
- **Oracle-Based Pricing**: Chainlink price feeds for accurate, on-chain pricing
- **Perpetual Positions**: Long/Short positions with isolated margin
- **Conservative Leverage**: Up to 5x leverage with strict risk controls
- **Funding Rates**: Maintains price alignment with spot markets
- **Consumer-Grade UX**: Familiar interface for traders and LPs

## Architecture

### Smart Contracts

- `OracleAdapter.sol` - Chainlink price feed integration with safety checks
- `PerpVault.sol` - Single liquidity pool for LP deposits
- `PerpPositions.sol` - Position storage and management
- `PerpTrading.sol` - Core trading logic (open/close positions)
- `PerpRisk.sol` - Risk management, leverage limits, liquidation checks
- `FundingRate.sol` - Funding rate calculations based on OI imbalance

### Frontend

- Next.js + React + TypeScript
- Trading interface with long/short controls
- Liquidity pool management
- Position tracking and management

## Risk Parameters (Grant-Safe)

- ✅ Max leverage: 5x
- ✅ Limited assets: FLOW + ETH (MVP)
- ✅ Oracle deviation checks
- ✅ Open interest caps per asset
- ✅ Maintenance margin: 5%
- ✅ Liquidation threshold: 6%
- ✅ Emergency pause functionality

## Installation

### Smart Contracts

```bash
npm install
npx hardhat compile
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Deployment

```bash
# Set environment variables
export PRIVATE_KEY=your_private_key
export FLOW_RPC_URL=https://testnet.evm.nodes.onflow.org

# Deploy to Flow Testnet
npx hardhat run scripts/deploy.js --network flowTestnet
```

## Grant Application Language

> "We are implementing a GMX-inspired oracle-based perpetual trading model, adapted specifically for Flow's low-fee, high-throughput environment, with conservative risk parameters and consumer-grade UX."

## License

MIT

## Disclaimer

This is an MVP implementation for grant evaluation. Production deployment requires:
- Comprehensive security audits
- Additional testing
- Enhanced risk management
- Liquidator bot infrastructure
- Governance mechanisms

