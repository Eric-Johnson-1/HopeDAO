// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract Treasury is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;
    bytes32 public constant DAO_ROLE = keccak256("DAO_ROLE");
    bytes32 public constant GUARDIAN_ROLE = keccak256("GUARDIAN_ROLE");
    uint256 public dailyLimit;
    mapping(uint256 => uint256) public dailyWithdrawn;

    event FundsReceived(address indexed from, uint256 amount);
    event FundsWithdrawn(address indexed to, uint256 amount);
    event TokenWithdrawn(address indexed token, address indexed to, uint256 amount);
    error DailyLimitExceeded();
    error EthTransferFailed();
    error ZeroAmount();

    constructor(address dao, address guardian, uint256 _dailyLimit) {
        _grantRole(DEFAULT_ADMIN_ROLE, dao);
        _grantRole(DAO_ROLE, dao);
        _grantRole(GUARDIAN_ROLE, guardian);
        dailyLimit = _dailyLimit;
    }

    function withdraw(address to, uint256 amount) external onlyRole(DAO_ROLE) nonReentrant whenNotPaused {
        if (amount == 0) revert ZeroAmount();
        uint256 today = block.timestamp / 1 days;
        if (dailyWithdrawn[today] + amount > dailyLimit) revert DailyLimitExceeded();
        dailyWithdrawn[today] += amount;
        (bool ok, ) = to.call{value: amount}("");
        if (!ok) revert EthTransferFailed();
        emit FundsWithdrawn(to, amount);
    }

    function withdrawToken(IERC20 token, address to, uint256 amount) external onlyRole(DAO_ROLE) nonReentrant whenNotPaused {
        if (amount == 0) revert ZeroAmount();
        token.safeTransfer(to, amount);
        emit TokenWithdrawn(address(token), to, amount);
    }

    function pause() external onlyRole(GUARDIAN_ROLE) { _pause(); }
    function unpause() external onlyRole(DAO_ROLE) { _unpause(); }
    receive() external payable { emit FundsReceived(msg.sender, msg.value); }
}
