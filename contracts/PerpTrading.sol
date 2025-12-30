// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./PerpVault.sol";
import "./PerpPositions.sol";
import "./PerpRisk.sol";
import "./FundingRate.sol";
import "./interfaces/IOracleAdapter.sol";

/**
 * @title PerpTrading
 * @notice Main trading contract - opens/closes perpetual positions
 */
contract PerpTrading is ReentrancyGuard {
    PerpVault public vault;
    PerpPositions public positions;
    PerpRisk public risk;
    FundingRate public funding;
    IOracleAdapter public oracle;
    
    IERC20 public immutable usdc;
    
    // Trading fees (in basis points)
    uint256 public openFeeBps = 10; // 0.1%
    uint256 public closeFeeBps = 10; // 0.1%
    
    address public admin;
    bool public paused;
    
    event PositionOpened(
        address indexed trader,
        address indexed indexToken,
        bool isLong,
        uint256 size,
        uint256 collateral,
        uint256 entryPrice,
        uint256 leverage
    );
    
    event PositionClosed(
        address indexed trader,
        address indexed indexToken,
        uint256 pnl,
        uint256 fee
    );
    
    modifier onlyAdmin() {
        require(msg.sender == admin, "PerpTrading: not admin");
        _;
    }
    
    modifier whenNotPaused() {
        require(!paused, "PerpTrading: paused");
        _;
    }
    
    constructor(
        address _vault,
        address _positions,
        address _risk,
        address _funding,
        address _oracle,
        address _usdc
    ) {
        vault = PerpVault(_vault);
        positions = PerpPositions(_positions);
        risk = PerpRisk(_risk);
        funding = FundingRate(_funding);
        oracle = IOracleAdapter(_oracle);
        usdc = IERC20(_usdc);
        admin = msg.sender;
    }
    
    /**
     * @notice Open a long or short position
     */
    function openPosition(
        address indexToken,
        bool isLong,
        uint256 size, // Position size in USD (8 decimals)
        uint256 collateral, // Collateral in USDC
        uint256 leverage // Leverage in basis points (500 = 5x)
    ) external nonReentrant whenNotPaused {
        require(size > 0 && collateral > 0, "PerpTrading: invalid params");
        require(leverage >= 100 && leverage <= 500, "PerpTrading: invalid leverage");
        
        // Transfer collateral
        usdc.transferFrom(msg.sender, address(this), collateral);
        
        // Validate trade
        risk.validateTrade(indexToken, isLong, size, collateral, leverage);
        
        // Get entry price
        (uint256 entryPrice, ) = oracle.getPrice(indexToken);
        
        // Calculate and collect fees
        uint256 openFee = (size * openFeeBps) / 10000;
        uint256 collateralAfterFee = collateral - openFee;
        
        // Transfer fee to vault
        usdc.transfer(address(vault), openFee);
        vault.collectFee(address(usdc), openFee);
        
        // Store position
        positions.openPosition(
            msg.sender,
            address(usdc),
            indexToken,
            isLong,
            size,
            collateralAfterFee,
            entryPrice,
            leverage
        );
        
        // Update OI
        risk.updateOI(indexToken, size, true);
        
        emit PositionOpened(msg.sender, indexToken, isLong, size, collateralAfterFee, entryPrice, leverage);
    }
    
    /**
     * @notice Close a position
     */
    function closePosition(address indexToken) external nonReentrant whenNotPaused {
        PerpPositions.Position memory pos = positions.getPosition(msg.sender, indexToken);
        require(pos.isOpen, "PerpTrading: no position");
        
        // Get current price
        (uint256 currentPrice, ) = oracle.getPrice(indexToken);
        
        // Calculate PnL
        int256 pnl;
        if (pos.isLong) {
            pnl = int256(pos.size) * (int256(currentPrice) - int256(pos.entryPrice)) / int256(pos.entryPrice);
        } else {
            pnl = int256(pos.size) * (int256(pos.entryPrice) - int256(currentPrice)) / int256(pos.entryPrice);
        }
        
        // Calculate funding payment
        uint256 timeDelta = block.timestamp - pos.lastFundingTime;
        int256 fundingPayment = funding.getFundingPayment(pos.indexToken, pos.size, pos.isLong, timeDelta);
        
        // Total settlement
        int256 totalSettlement = int256(pos.collateral) + pnl - fundingPayment;
        
        // Calculate close fee
        uint256 closeFee = (pos.size * closeFeeBps) / 10000;
        
        uint256 payout;
        if (totalSettlement > int256(closeFee)) {
            payout = uint256(totalSettlement) - closeFee;
        } else {
            // Position lost more than collateral (should have been liquidated)
            payout = 0;
        }
        
        // Transfer fees to vault
        if (closeFee > 0) {
            usdc.transfer(address(vault), closeFee);
            vault.collectFee(address(usdc), closeFee);
        }
        
        // Close position
        positions.closePosition(msg.sender, indexToken);
        
        // Update OI
        risk.updateOI(indexToken, pos.size, false);
        
        // Transfer payout to trader
        if (payout > 0) {
            usdc.transfer(msg.sender, payout);
        }
        
        emit PositionClosed(msg.sender, indexToken, uint256(pnl), closeFee);
    }
    
    /**
     * @notice Liquidate an underwater position
     * @param trader Address of trader with underwater position
     * @param indexToken Token address of the position
     */
    function liquidatePosition(address trader, address indexToken) external nonReentrant whenNotPaused {
        PerpPositions.Position memory pos = positions.getPosition(trader, indexToken);
        require(pos.isOpen, "PerpTrading: no position");
        
        // Check if position should be liquidated
        (bool shouldLiquidate, uint256 newCollateral) = risk.shouldLiquidate(trader, indexToken);
        require(shouldLiquidate, "PerpTrading: position not liquidatable");
        
        // Get current price
        (uint256 currentPrice, ) = oracle.getPrice(indexToken);
        
        // Calculate PnL
        int256 pnl;
        if (pos.isLong) {
            pnl = int256(pos.size) * (int256(currentPrice) - int256(pos.entryPrice)) / int256(pos.entryPrice);
        } else {
            pnl = int256(pos.size) * (int256(pos.entryPrice) - int256(currentPrice)) / int256(pos.entryPrice);
        }
        
        // Calculate funding payment
        uint256 timeDelta = block.timestamp - pos.lastFundingTime;
        int256 fundingPayment = funding.getFundingPayment(pos.indexToken, pos.size, pos.isLong, timeDelta);
        
        // Total settlement (will be negative/zero for liquidated positions)
        int256 totalSettlement = int256(pos.collateral) + pnl - fundingPayment;
        
        // Liquidation penalty (goes to vault)
        uint256 liquidationPenalty = (pos.collateral * 50) / 10000; // 0.5% penalty
        
        // Remaining collateral after penalty goes to vault
        uint256 remainingCollateral = pos.collateral > liquidationPenalty 
            ? pos.collateral - liquidationPenalty 
            : 0;
        
        // Transfer liquidation penalty to vault
        if (liquidationPenalty > 0 && remainingCollateral >= liquidationPenalty) {
            usdc.transfer(address(vault), liquidationPenalty);
            vault.collectFee(address(usdc), liquidationPenalty);
        }
        
        // Transfer remaining collateral to vault
        if (remainingCollateral > liquidationPenalty) {
            usdc.transfer(address(vault), remainingCollateral - liquidationPenalty);
        }
        
        // Close position
        positions.closePosition(trader, indexToken);
        
        // Update OI
        risk.updateOI(indexToken, pos.size, false);
        
        emit PositionClosed(trader, indexToken, uint256(pnl), liquidationPenalty);
    }
    
    function pause() external onlyAdmin {
        paused = true;
    }
    
    function unpause() external onlyAdmin {
        paused = false;
    }
}

