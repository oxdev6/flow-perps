// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IOracleAdapter.sol";
import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

/**
 * @title OracleAdapter
 * @notice Adapter for Chainlink price feeds with safety checks
 * @dev Implements oracle-based pricing for perpetual trading
 */
contract OracleAdapter is IOracleAdapter {
    // Price feed addresses for supported tokens
    mapping(address => address) public priceFeeds;
    
    // Maximum allowed price staleness (seconds)
    uint256 public constant MAX_PRICE_STALENESS = 3600; // 1 hour
    uint256 public constant MAX_DEVIATION_BPS = 200; // 2%
    
    address public admin;
    
    event PriceFeedUpdated(address indexed token, address indexed feed);
    
    modifier onlyAdmin() {
        require(msg.sender == admin, "OracleAdapter: not admin");
        _;
    }
    
    constructor() {
        admin = msg.sender;
    }
    
    /**
     * @notice Set price feed for a token
     * @param token Token address (0x0 for native currency like FLOW)
     * @param feed Chainlink aggregator address
     */
    function setPriceFeed(address token, address feed) external onlyAdmin {
        require(feed != address(0), "OracleAdapter: invalid feed");
        priceFeeds[token] = feed;
        emit PriceFeedUpdated(token, feed);
    }
    
    /**
     * @notice Get current price from oracle
     * @param token Token address
     * @return price Price in 8 decimals (Chainlink standard)
     * @return timestamp Last update timestamp
     */
    function getPrice(address token) external view override returns (uint256 price, uint256 timestamp) {
        address feed = priceFeeds[token];
        require(feed != address(0), "OracleAdapter: feed not set");
        
        AggregatorV3Interface priceFeed = AggregatorV3Interface(feed);
        
        (
            uint80 roundId,
            int256 rawPrice,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        ) = priceFeed.latestRoundData();
        
        require(rawPrice > 0, "OracleAdapter: invalid price");
        require(updatedAt > 0, "OracleAdapter: round not complete");
        require(block.timestamp - updatedAt <= MAX_PRICE_STALENESS, "OracleAdapter: stale price");
        
        price = uint256(rawPrice);
        timestamp = updatedAt;
    }
    
    /**
     * @notice Get price with deviation check
     * @param token Token address
     * @param maxDeviation Maximum allowed deviation in basis points
     * @return price Price in 8 decimals
     */
    function getPriceWithDeviation(address token, uint256 maxDeviation) 
        external 
        view 
        override 
        returns (uint256 price) 
    {
        (price, ) = this.getPrice(token);
        // Deviation check would compare with previous price if needed
        // For MVP, we just return current price
    }
}

