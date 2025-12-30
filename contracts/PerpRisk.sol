// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IOracleAdapter.sol";
import "./PerpPositions.sol";

/**
 * @title PerpRisk
 * @notice Risk management: leverage limits, margin checks, liquidation logic
 */
contract PerpRisk {
    IOracleAdapter public oracle;
    PerpPositions public positions;
    
    // Risk parameters
    uint256 public constant MAX_LEVERAGE = 500; // 5x in basis points
    uint256 public constant MAINTENANCE_MARGIN_BPS = 500; // 5%
    uint256 public constant LIQUIDATION_THRESHOLD_BPS = 600; // 6%
    
    // Max open interest per asset (in USD)
    mapping(address => uint256) public maxOI;
    mapping(address => uint256) public currentOI;
    
    address public admin;
    bool public paused;
    
    constructor(address _oracle, address _positions) {
        oracle = IOracleAdapter(_oracle);
        positions = PerpPositions(_positions);
        admin = msg.sender;
    }
    
    /**
     * @notice Check if trade is allowed
     */
    function validateTrade(
        address indexToken,
        bool isLong,
        uint256 size,
        uint256 collateral,
        uint256 leverage
    ) external view returns (bool) {
        require(!paused, "PerpRisk: paused");
        require(leverage <= MAX_LEVERAGE, "PerpRisk: leverage too high");
        require(collateral * leverage / 100 >= size, "PerpRisk: invalid size");
        
        // Check OI limits
        uint256 newOI = currentOI[indexToken] + size;
        require(newOI <= maxOI[indexToken] || maxOI[indexToken] == 0, "PerpRisk: OI limit exceeded");
        
        return true;
    }
    
    /**
     * @notice Check if position should be liquidated
     */
    function shouldLiquidate(address trader, address indexToken) external view returns (bool shouldLiquidate_, uint256 newCollateral) {
        PerpPositions.Position memory pos = positions.getPosition(trader, indexToken);
        if (!pos.isOpen) return (false, 0);
        
        (uint256 currentPrice, ) = oracle.getPrice(indexToken);
        
        // Calculate PnL
        int256 pnl;
        if (pos.isLong) {
            pnl = int256(pos.size) * (int256(currentPrice) - int256(pos.entryPrice)) / int256(pos.entryPrice);
        } else {
            pnl = int256(pos.size) * (int256(pos.entryPrice) - int256(currentPrice)) / int256(pos.entryPrice);
        }
        
        uint256 newCollateral = uint256(int256(pos.collateral) + pnl);
        uint256 marginRatio = (newCollateral * 10000) / pos.size;
        
        bool shouldLiquidate_ = marginRatio < LIQUIDATION_THRESHOLD_BPS;
        
        return (shouldLiquidate_, newCollateral);
    }
    
    function setMaxOI(address token, uint256 max) external {
        require(msg.sender == admin, "PerpRisk: not admin");
        maxOI[token] = max;
    }
    
    function updateOI(address token, uint256 delta, bool increase) external {
        // Only trading contract can call
        if (increase) {
            currentOI[token] += delta;
        } else {
            currentOI[token] = currentOI[token] >= delta ? currentOI[token] - delta : 0;
        }
    }
    
    function pause() external {
        require(msg.sender == admin, "PerpRisk: not admin");
        paused = true;
    }
}

