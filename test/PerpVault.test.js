const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PerpVault", function () {
  let mockUSDC;
  let oracleAdapter;
  let vault;
  let owner;
  let user1;

  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();

    // Deploy MockUSDC
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();

    // Deploy OracleAdapter
    const OracleAdapter = await ethers.getContractFactory("OracleAdapter");
    oracleAdapter = await OracleAdapter.deploy();
    await oracleAdapter.waitForDeployment();

    // Deploy PerpVault
    const PerpVault = await ethers.getContractFactory("PerpVault");
    vault = await PerpVault.deploy(await mockUSDC.getAddress(), await oracleAdapter.getAddress());
    await vault.waitForDeployment();

    // Mint USDC to user1
    await mockUSDC.mint(user1.address, ethers.parseUnits("10000", 6));
  });

  describe("Deposit", function () {
    it("Should allow users to deposit USDC", async function () {
      const amount = ethers.parseUnits("1000", 6);
      await mockUSDC.connect(user1).approve(await vault.getAddress(), amount);
      
      await expect(vault.connect(user1).depositUSDC(amount))
        .to.emit(vault, "Deposit");
    });

    it("Should mint LP tokens on first deposit", async function () {
      const amount = ethers.parseUnits("1000", 6);
      await mockUSDC.connect(user1).approve(await vault.getAddress(), amount);
      await vault.connect(user1).depositUSDC(amount);
      
      const lpBalance = await vault.lpBalances(user1.address);
      expect(lpBalance).to.equal(amount);
    });

    it("Should revert if amount is zero", async function () {
      await expect(vault.connect(user1).depositUSDC(0))
        .to.be.revertedWith("PerpVault: amount must be > 0");
    });
  });

  describe("Withdraw", function () {
    beforeEach(async function () {
      const amount = ethers.parseUnits("1000", 6);
      await mockUSDC.connect(user1).approve(await vault.getAddress(), amount);
      await vault.connect(user1).depositUSDC(amount);
    });

    it("Should allow users to withdraw USDC", async function () {
      const lpAmount = await vault.lpBalances(user1.address);
      await expect(vault.connect(user1).withdrawUSDC(lpAmount))
        .to.emit(vault, "Withdraw");
    });

    it("Should revert if insufficient LP balance", async function () {
      const largeAmount = ethers.parseUnits("10000", 18);
      await expect(vault.connect(user1).withdrawUSDC(largeAmount))
        .to.be.revertedWith("PerpVault: insufficient LP");
    });
  });
});

