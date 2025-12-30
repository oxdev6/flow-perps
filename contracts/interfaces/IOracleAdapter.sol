// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IOracleAdapter {
    function getPrice(address token) external view returns (uint256 price, uint256 timestamp);
    function getPriceWithDeviation(address token, uint256 maxDeviation) external view returns (uint256 price);
}

