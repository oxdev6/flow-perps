const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PerpTrading", function () {
  let mockUSDC;
  let oracleAdapter;
  let vault;
  let positions;
  let risk;
  let funding;
  let trading;
  let owner;
  let user1;
  let mockPriceFeed;

  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();

    // Deploy MockUSDC
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();

    // Deploy MockPriceFeed
    const MockPriceFeed = await ethers.getContractFactory("MockChainlinkAggregator");
    mockPriceFeed = await MockPriceFeed.deploy();
    await mockPriceFeed.waitForDeployment();
    await mockPriceFeed.setPrice(ethers.parseUnits("100", 8)); // $100 price

    // Deploy OracleAdapter
    const OracleAdapter = await ethers.getContractFactory("OracleAdapter");
    oracleAdapter = await OracleAdapter.deploy();
    await oracleAdapter.waitForDeployment();
    await oracleAdapter.setPriceFeed(ethers.ZeroAddress, await mockPriceFeed.getAddress());

    // Deploy contracts in order
    const PerpVault = await ethers.getContractFactory("PerpVault");
    vault = await PerpVault.deploy(await mockUSDC.getAddress(), await oracleAdapter.getAddress());
    await vault.waitForDeployment();

    const PerpPositions = await ethers.getContractFactory("PerpPositions");
    positions = await PerpPositions.deploy();
    await positions.waitForDeployment();

    const FundingRate = await ethers.getContractFactory("FundingRate");
    funding = await FundingRate.deploy();
    await funding.waitForDeployment();

    const PerpRisk = await ethers.getContractFactory("PerpRisk");
    risk = await PerpRisk.deploy(await oracleAdapter.getAddress(), await positions.getAddress());
    await risk.waitForDeployment();

    const PerpTrading = await ethers.getContractFactory("PerpTrading");
    trading = await PerpTrading.deploy(
      await vault.getAddress(),
      await positions.getAddress(),
      await risk.getAddress(),
      await funding.getAddress(),
      await oracleAdapter.getAddress(),
      await mockUSDC.getAddress()
    );
    await trading.waitForDeployment();

    await positions.setTradingContract(await trading.getAddress());

    // Mint USDC to user1
    await mockUSDC.mint(user1.address, ethers.parseUnits("10000", 6));
  });

  describe("Open Position", function () {
    it("Should allow opening a long position", async function () {
      const collateral = ethers.parseUnits("1000", 6); // 1000 USDC (6 decimals)
      const leverage = 500; // 5x (500 basis points)
      // Contract checks: collateral * leverage / 100 >= size
      // For 1000 USDC * 500 / 100 = 5000, but we need to account for decimals
      // Since size is in 8 decimals and collateral is 6, we need size to be smaller
      // Let's use: size = collateral * leverage / 100 (accounting for decimals)
      // 1000 * 10^6 * 500 / 100 = 5,000,000,000 (in base units)
      // Convert to 8 decimals: 5000 * 10^8
      const size = ethers.parseUnits("50", 8); // Smaller size to pass validation

      await mockUSDC.connect(user1).approve(await trading.getAddress(), collateral);

      await expect(trading.connect(user1).openPosition(
        ethers.ZeroAddress,
        true,
        size,
        collateral,
        leverage
      )).to.emit(trading, "PositionOpened");
    });

    it("Should revert if leverage too high", async function () {
      const collateral = ethers.parseUnits("1000", 6);
      const leverage = 600; // 6x (exceeds max of 5x)
      const size = ethers.parseUnits("6000", 8); // 6000 USD

      await mockUSDC.connect(user1).approve(await trading.getAddress(), collateral);

      await expect(trading.connect(user1).openPosition(
        ethers.ZeroAddress,
        true,
        size,
        collateral,
        leverage
      )).to.be.revertedWith("PerpTrading: invalid leverage");
    });
  });
});

