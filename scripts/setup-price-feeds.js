/**
 * Script to set up Chainlink price feeds for OracleAdapter
 * 
 * Usage: 
 *   node scripts/setup-price-feeds.js --network flowTestnet
 * 
 * Make sure to update the price feed addresses with actual Chainlink aggregator addresses on Flow
 */

const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Setting up price feeds with account:", deployer.address);

  // Get OracleAdapter address from environment or use deployed address
  const ORACLE_ADAPTER_ADDRESS = process.env.ORACLE_ADAPTER_ADDRESS || "0x..."; // Update this
  
  if (ORACLE_ADAPTER_ADDRESS === "0x...") {
    console.error("Please set ORACLE_ADAPTER_ADDRESS environment variable");
    process.exit(1);
  }

  const OracleAdapter = await hre.ethers.getContractFactory("OracleAdapter");
  const oracle = OracleAdapter.attach(ORACLE_ADAPTER_ADDRESS);

  // FLOW/USD Price Feed Address
  // For testnet: Use mock price feed or actual Chainlink address
  // For mainnet: Use actual Chainlink aggregator address
  const FLOW_PRICE_FEED = process.env.FLOW_PRICE_FEED || "0x0000000000000000000000000000000000000000";
  
  // ETH/USD Price Feed Address
  const ETH_PRICE_FEED = process.env.ETH_PRICE_FEED || "0x0000000000000000000000000000000000000000";

  // Token addresses
  // Use 0x0 for native currency (FLOW native)
  // Or use actual token contract addresses if tokens are ERC20
  const FLOW_TOKEN = process.env.FLOW_TOKEN_ADDRESS || "0x0000000000000000000000000000000000000000";
  const ETH_TOKEN = process.env.ETH_TOKEN_ADDRESS || "0x0000000000000000000000000000000000000000";
  
  console.log("\n=== Price Feed Configuration ===");
  console.log("FLOW Token:", FLOW_TOKEN);
  console.log("ETH Token:", ETH_TOKEN);
  console.log("FLOW Price Feed:", FLOW_PRICE_FEED);
  console.log("ETH Price Feed:", ETH_PRICE_FEED);
  
  if (FLOW_PRICE_FEED === "0x0000000000000000000000000000000000000000" && 
      ETH_PRICE_FEED === "0x0000000000000000000000000000000000000000") {
    console.log("\n⚠️  WARNING: No price feeds configured!");
    console.log("Set FLOW_PRICE_FEED and ETH_PRICE_FEED environment variables");
    console.log("Or deploy mock price feeds for testing");
  }

  console.log("\n=== Setting up price feeds ===");
  
  if (FLOW_PRICE_FEED !== "0x0000000000000000000000000000000000000000") {
    console.log(`Setting FLOW price feed: ${FLOW_PRICE_FEED}`);
    const tx1 = await oracle.setPriceFeed(FLOW_TOKEN, FLOW_PRICE_FEED);
    await tx1.wait();
    console.log("✓ FLOW price feed set");
  }

  if (ETH_PRICE_FEED !== "0x0000000000000000000000000000000000000000") {
    console.log(`Setting ETH price feed: ${ETH_PRICE_FEED}`);
    const tx2 = await oracle.setPriceFeed(ETH_TOKEN, ETH_PRICE_FEED);
    await tx2.wait();
    console.log("✓ ETH price feed set");
  }

  console.log("\n=== Price feeds configured ===");
  
  // Verify
  const flowPrice = await oracle.getPrice(FLOW_TOKEN);
  console.log("FLOW price:", hre.ethers.formatUnits(flowPrice[0], 8));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

