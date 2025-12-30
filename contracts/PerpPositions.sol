// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title PerpPositions
 * @notice Stores and manages perpetual positions
 */
contract PerpPositions {
    struct Position {
        address trader;
        address collateralToken; // USDC
        address indexToken; // FLOW, ETH, etc
        bool isLong;
        uint256 size; // Position size in USD
        uint256 collateral; // Collateral amount
        uint256 entryPrice;
        uint256 leverage;
        uint256 lastFundingTime;
        bool isOpen;
    }
    
    // User => token => position
    mapping(address => mapping(address => Position)) public positions;
    
    // Track all open positions
    Position[] public openPositions;
    
    address public tradingContract;
    address public admin;
    
    modifier onlyTrading() {
        require(msg.sender == tradingContract, "PerpPositions: not trading contract");
        _;
    }
    
    constructor() {
        admin = msg.sender;
    }
    
    function setTradingContract(address _trading) external {
        require(msg.sender == admin, "PerpPositions: not admin");
        tradingContract = _trading;
    }
    
    function openPosition(
        address trader,
        address collateralToken,
        address indexToken,
        bool isLong,
        uint256 size,
        uint256 collateral,
        uint256 entryPrice,
        uint256 leverage
    ) external onlyTrading {
        Position storage pos = positions[trader][indexToken];
        require(!pos.isOpen, "PerpPositions: position already open");
        
        pos.trader = trader;
        pos.collateralToken = collateralToken;
        pos.indexToken = indexToken;
        pos.isLong = isLong;
        pos.size = size;
        pos.collateral = collateral;
        pos.entryPrice = entryPrice;
        pos.leverage = leverage;
        pos.lastFundingTime = block.timestamp;
        pos.isOpen = true;
        
        openPositions.push(pos);
    }
    
    function closePosition(address trader, address indexToken) external onlyTrading returns (Position memory) {
        Position storage pos = positions[trader][indexToken];
        require(pos.isOpen, "PerpPositions: no position");
        
        pos.isOpen = false;
        
        // Remove from openPositions array (simplified - in production use mapping)
        return pos;
    }
    
    function getPosition(address trader, address indexToken) external view returns (Position memory) {
        return positions[trader][indexToken];
    }
    
    function updatePositionSize(address trader, address indexToken, uint256 newSize) external onlyTrading {
        Position storage pos = positions[trader][indexToken];
        require(pos.isOpen, "PerpPositions: position not open");
        pos.size = newSize;
    }
    
    function updatePositionCollateral(address trader, address indexToken, uint256 newCollateral) external onlyTrading {
        Position storage pos = positions[trader][indexToken];
        require(pos.isOpen, "PerpPositions: position not open");
        pos.collateral = newCollateral;
    }
}
