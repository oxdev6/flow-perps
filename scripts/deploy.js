const hre = require("hardhat");

async function main() {
  // Deploy order matters due to dependencies
  console.log("Deploying FlowPerps contracts...");

  // 0. Deploy MockUSDC if needed (for testing)
  let USDC_ADDRESS = process.env.USDC_ADDRESS;
  if (!USDC_ADDRESS || USDC_ADDRESS === "0x0000000000000000000000000000000000000000") {
    console.log("\n0. Deploying MockUSDC...");
    const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
    const mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();
    USDC_ADDRESS = await mockUSDC.getAddress();
    console.log("MockUSDC deployed to:", USDC_ADDRESS);
  } else {
    console.log("\nUsing existing USDC at:", USDC_ADDRESS);
  }

  // 1. Deploy Oracle Adapter
  console.log("\n1. Deploying OracleAdapter...");
  const OracleAdapter = await hre.ethers.getContractFactory("OracleAdapter");
  const oracle = await OracleAdapter.deploy();
  await oracle.waitForDeployment();
  console.log("OracleAdapter deployed to:", await oracle.getAddress());
  
  const PerpVault = await hre.ethers.getContractFactory("PerpVault");
  const vault = await PerpVault.deploy(USDC_ADDRESS, await oracle.getAddress());
  await vault.waitForDeployment();
  console.log("PerpVault deployed to:", await vault.getAddress());

  // 3. Deploy PerpPositions
  const PerpPositions = await hre.ethers.getContractFactory("PerpPositions");
  const positions = await PerpPositions.deploy();
  await positions.waitForDeployment();
  console.log("PerpPositions deployed to:", await positions.getAddress());

  // 4. Deploy FundingRate
  const FundingRate = await hre.ethers.getContractFactory("FundingRate");
  const funding = await FundingRate.deploy();
  await funding.waitForDeployment();
  console.log("FundingRate deployed to:", await funding.getAddress());

  // 5. Deploy PerpRisk
  const PerpRisk = await hre.ethers.getContractFactory("PerpRisk");
  const risk = await PerpRisk.deploy(await oracle.getAddress(), await positions.getAddress());
  await risk.waitForDeployment();
  console.log("PerpRisk deployed to:", await risk.getAddress());

  // 6. Deploy PerpTrading
  const PerpTrading = await hre.ethers.getContractFactory("PerpTrading");
  const trading = await PerpTrading.deploy(
    await vault.getAddress(),
    await positions.getAddress(),
    await risk.getAddress(),
    await funding.getAddress(),
    await oracle.getAddress(),
    USDC_ADDRESS
  );
  await trading.waitForDeployment();
  console.log("PerpTrading deployed to:", await trading.getAddress());

  // 7. Set trading contract address in positions
  await positions.setTradingContract(await trading.getAddress());
  console.log("Contracts linked!");

  console.log("\n=== Deployment Complete ===");
  console.log("OracleAdapter:", await oracle.getAddress());
  console.log("PerpVault:", await vault.getAddress());
  console.log("PerpPositions:", await positions.getAddress());
  console.log("FundingRate:", await funding.getAddress());
  console.log("PerpRisk:", await risk.getAddress());
  console.log("PerpTrading:", await trading.getAddress());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

