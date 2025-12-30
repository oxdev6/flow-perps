// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title FundingRate
 * @notice Calculates funding rates to keep perpetual prices aligned with spot
 */
contract FundingRate {
    // Funding rate per second (in basis points)
    mapping(address => int256) public fundingRates;
    
    // Last funding update time per token
    mapping(address => uint256) public lastFundingTime;
    
    // Long/short OI for funding calculation
    mapping(address => uint256) public longOI;
    mapping(address => uint256) public shortOI;
    
    address public admin;
    
    uint256 public constant FUNDING_INTERVAL = 3600; // 1 hour
    uint256 public constant MAX_FUNDING_RATE = 100; // 1% per hour max
    
    constructor() {
        admin = msg.sender;
    }
    
    /**
     * @notice Update funding rate based on OI imbalance
     */
    function updateFundingRate(address token, uint256 _longOI, uint256 _shortOI) external {
        longOI[token] = _longOI;
        shortOI[token] = _shortOI;
        
        uint256 totalOI = _longOI + _shortOI;
        if (totalOI == 0) {
            fundingRates[token] = 0;
            lastFundingTime[token] = block.timestamp;
            return;
        }
        
        // Calculate funding rate: positive if longs pay shorts, negative if shorts pay longs
        int256 imbalance = int256(_longOI) - int256(_shortOI);
        int256 rate = (imbalance * int256(MAX_FUNDING_RATE)) / int256(totalOI);
        
        // Clamp to max
        if (rate > int256(MAX_FUNDING_RATE)) rate = int256(MAX_FUNDING_RATE);
        if (rate < -int256(MAX_FUNDING_RATE)) rate = -int256(MAX_FUNDING_RATE);
        
        fundingRates[token] = rate;
        lastFundingTime[token] = block.timestamp;
    }
    
    /**
     * @notice Get funding payment for a position
     */
    function getFundingPayment(address token, uint256 positionSize, bool isLong, uint256 timeDelta) 
        external 
        view 
        returns (int256 payment) 
    {
        int256 rate = fundingRates[token];
        if (rate == 0) return 0;
        
        // Longs pay if rate is positive, shorts pay if rate is negative
        payment = (int256(positionSize) * rate * int256(timeDelta)) / (int256(FUNDING_INTERVAL) * 10000);
        
        if (isLong) {
            // Longs pay when rate is positive
            return payment;
        } else {
            // Shorts pay when rate is negative (so they receive when rate is positive)
            return -payment;
        }
    }
}

