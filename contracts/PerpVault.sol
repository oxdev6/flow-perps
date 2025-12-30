// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./interfaces/IOracleAdapter.sol";

/**
 * @title PerpVault
 * @notice Single liquidity pool that acts as counterparty to traders
 * @dev LP deposits USDC/FLOW/ETH, earns trading fees + funding fees
 */
contract PerpVault is ReentrancyGuard {
    IERC20 public immutable usdc;
    IOracleAdapter public oracle;
    
    // Total assets in pool (by token)
    mapping(address => uint256) public totalAssets;
    
    // LP balances
    mapping(address => uint256) public lpBalances;
    uint256 public totalLpSupply;
    
    address public admin;
    bool public paused;
    
    // Fee collection
    uint256 public totalFeesCollected; // in USDC
    
    event Deposit(address indexed user, address indexed token, uint256 amount, uint256 lpAmount);
    event Withdraw(address indexed user, address indexed token, uint256 amount, uint256 lpAmount);
    event FeeCollected(address indexed token, uint256 amount);
    
    modifier onlyAdmin() {
        require(msg.sender == admin, "PerpVault: not admin");
        _;
    }
    
    modifier whenNotPaused() {
        require(!paused, "PerpVault: paused");
        _;
    }
    
    constructor(address _usdc, address _oracle) {
        usdc = IERC20(_usdc);
        oracle = IOracleAdapter(_oracle);
        admin = msg.sender;
    }
    
    /**
     * @notice Deposit USDC into pool and receive LP tokens
     */
    function depositUSDC(uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "PerpVault: amount must be > 0");
        
        IERC20(usdc).transferFrom(msg.sender, address(this), amount);
        
        uint256 lpAmount;
        if (totalLpSupply == 0) {
            lpAmount = amount;
        } else {
            // Calculate LP tokens based on pool value
            lpAmount = (amount * totalLpSupply) / getPoolValue();
        }
        
        totalAssets[address(usdc)] += amount;
        lpBalances[msg.sender] += lpAmount;
        totalLpSupply += lpAmount;
        
        emit Deposit(msg.sender, address(usdc), amount, lpAmount);
    }
    
    /**
     * @notice Withdraw USDC from pool
     */
    function withdrawUSDC(uint256 lpAmount) external nonReentrant whenNotPaused {
        require(lpAmount > 0 && lpBalances[msg.sender] >= lpAmount, "PerpVault: insufficient LP");
        
        uint256 usdcAmount = (lpAmount * getPoolValue()) / totalLpSupply;
        require(usdcAmount <= totalAssets[address(usdc)], "PerpVault: insufficient liquidity");
        
        lpBalances[msg.sender] -= lpAmount;
        totalLpSupply -= lpAmount;
        totalAssets[address(usdc)] -= usdcAmount;
        
        IERC20(usdc).transfer(msg.sender, usdcAmount);
        
        emit Withdraw(msg.sender, address(usdc), usdcAmount, lpAmount);
    }
    
    /**
     * @notice Get total pool value in USDC
     */
    function getPoolValue() public view returns (uint256) {
        return totalAssets[address(usdc)];
    }
    
    /**
     * @notice Collect fees (called by trading contract)
     */
    function collectFee(address token, uint256 amount) external {
        // Only trading contract can call this
        // In production, add access control
        totalFeesCollected += amount;
        emit FeeCollected(token, amount);
    }
    
    function pause() external onlyAdmin {
        paused = true;
    }
    
    function unpause() external onlyAdmin {
        paused = false;
    }
}
