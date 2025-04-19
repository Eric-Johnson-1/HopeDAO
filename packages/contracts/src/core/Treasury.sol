// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title Treasury
 * @author HopeDAO Team
 * @notice DAO treasury contract that manages protocol fees, matching pools, and community funds.
 * @dev Controlled by the DAO governance (Governor + Timelock). Supports both ETH and ERC-20 tokens.
 *      Includes rate limiting for withdrawals to mitigate the impact of governance attacks.
 *
 *      Fund Sources:
 *      - Protocol fees from campaigns (configurable, initially 0.5%)
 *      - Donations directly to the DAO
 *      - Quadratic funding matching pool contributions
 *
 *      Fund Uses:
 *      - Quadratic funding matching pools
 *      - Platform development and maintenance
 *      - Community grants and incentives
 *      - Verifier rewards
 */
contract Treasury is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // ==================== Roles ====================

    /// @notice Role for DAO governance (timelock) to execute spending proposals
    bytes32 public constant GOVERNOR_ROLE = keccak256("GOVERNOR_ROLE");

    /// @notice Role for emergency guardians (multisig)
    bytes32 public constant GUARDIAN_ROLE = keccak256("GUARDIAN_ROLE");

    // ==================== State Variables ====================

    /// @notice Daily withdrawal limit for ETH (in wei)
    uint256 public dailyWithdrawLimit;

    /// @notice Mapping of token address to daily withdrawal limit
    mapping(address => uint256) public tokenDailyLimits;

    /// @notice Rolling 24-hour withdrawal tracker for ETH
    uint256 public dailyWithdrawn;

    /// @notice Mapping of token to rolling 24-hour withdrawal tracker
    mapping(address => uint256) public tokenDailyWithdrawn;

    /// @notice Timestamp of current withdrawal window start
    uint256 public withdrawWindowStart;

    /// @notice Total protocol fees collected (ETH)
    uint256 public totalFeesCollected;

    /// @notice Total matching funds distributed
    uint256 public totalMatchingDistributed;

    // ==================== Events ====================

    event FundsDeposited(address indexed from, address indexed token, uint256 amount);
    event FundsWithdrawn(address indexed to, address indexed token, uint256 amount, string reason);
    event MatchingPoolFunded(address indexed token, uint256 amount);
    event MatchingFundsDistributed(address indexed campaign, uint256 amount);
    event DailyLimitUpdated(address indexed token, uint256 newLimit);
    event EmergencyWithdrawal(address indexed to, address indexed token, uint256 amount);

    // ==================== Errors ====================

    error ZeroAddress();
    error ZeroAmount();
    error DailyLimitExceeded(uint256 requested, uint256 remaining);
    error InsufficientBalance(uint256 requested, uint256 available);
    error EthTransferFailed();

    // ==================== Constructor ====================

    /**
     * @notice Deploys the DAO Treasury.
     * @param admin The default admin (governance timelock).
     * @param guardian The emergency guardian (multisig).
     * @param _dailyWithdrawLimit Initial daily ETH withdrawal limit.
     */
    constructor(address admin, address guardian, uint256 _dailyWithdrawLimit) {
        if (admin == address(0) || guardian == address(0)) revert ZeroAddress();

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(GOVERNOR_ROLE, admin);
        _grantRole(GUARDIAN_ROLE, guardian);

        dailyWithdrawLimit = _dailyWithdrawLimit;
        withdrawWindowStart = block.timestamp;
    }

    // ==================== Deposit Functions ====================

    /**
     * @notice Deposit ETH into the treasury.
     */
    function deposit() external payable {
        if (msg.value == 0) revert ZeroAmount();
        totalFeesCollected += msg.value;
        emit FundsDeposited(msg.sender, address(0), msg.value);
    }

    /**
     * @notice Deposit ERC-20 tokens into the treasury.
     * @param token The token address.
     * @param amount The amount to deposit.
     */
    function depositToken(address token, uint256 amount) external {
        if (token == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        emit FundsDeposited(msg.sender, token, amount);
    }

    // ==================== Withdrawal Functions ====================

    /**
     * @notice Withdraw ETH from the treasury (governance only).
     * @param to Recipient address.
     * @param amount Amount to withdraw.
     * @param reason Description of the withdrawal purpose.
     */
    function withdraw(
        address to,
        uint256 amount,
        string calldata reason
    ) external onlyRole(GOVERNOR_ROLE) nonReentrant whenNotPaused {
        if (to == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();
        if (amount > address(this).balance) {
            revert InsufficientBalance(amount, address(this).balance);
        }

        _checkAndUpdateDailyLimit(address(0), amount);

        (bool success,) = to.call{value: amount}("");
        if (!success) revert EthTransferFailed();

        emit FundsWithdrawn(to, address(0), amount, reason);
    }

    /**
     * @notice Withdraw ERC-20 tokens from the treasury (governance only).
     * @param token The token address.
     * @param to Recipient address.
     * @param amount Amount to withdraw.
     * @param reason Description of the withdrawal purpose.
     */
    function withdrawToken(
        address token,
        address to,
        uint256 amount,
        string calldata reason
    ) external onlyRole(GOVERNOR_ROLE) nonReentrant whenNotPaused {
        if (to == address(0) || token == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        uint256 balance = IERC20(token).balanceOf(address(this));
        if (amount > balance) revert InsufficientBalance(amount, balance);

        _checkAndUpdateDailyLimit(token, amount);

        IERC20(token).safeTransfer(to, amount);

        emit FundsWithdrawn(to, token, amount, reason);
    }

    /**
     * @notice Distribute matching funds to a campaign (governance only).
     * @param campaign The campaign contract address.
     * @param token The token to distribute (address(0) for ETH).
     * @param amount The matching amount.
     */
    function distributeMatchingFunds(
        address campaign,
        address token,
        uint256 amount
    ) external onlyRole(GOVERNOR_ROLE) nonReentrant whenNotPaused {
        if (campaign == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        _checkAndUpdateDailyLimit(token, amount);
        totalMatchingDistributed += amount;

        if (token == address(0)) {
            if (amount > address(this).balance) {
                revert InsufficientBalance(amount, address(this).balance);
            }
            (bool success,) = campaign.call{value: amount}("");
            if (!success) revert EthTransferFailed();
        } else {
            IERC20(token).safeTransfer(campaign, amount);
        }

        emit MatchingFundsDistributed(campaign, amount);
    }

    // ==================== Admin Functions ====================

    /**
     * @notice Set daily withdrawal limit for ETH.
     * @param newLimit New daily limit in wei.
     */
    function setDailyWithdrawLimit(uint256 newLimit) external onlyRole(DEFAULT_ADMIN_ROLE) {
        dailyWithdrawLimit = newLimit;
        emit DailyLimitUpdated(address(0), newLimit);
    }

    /**
     * @notice Set daily withdrawal limit for a specific token.
     * @param token The token address.
     * @param newLimit New daily limit.
     */
    function setTokenDailyLimit(address token, uint256 newLimit) external onlyRole(DEFAULT_ADMIN_ROLE) {
        tokenDailyLimits[token] = newLimit;
        emit DailyLimitUpdated(token, newLimit);
    }

    /**
     * @notice Emergency pause (guardian or admin).
     */
    function pause() external onlyRole(GUARDIAN_ROLE) {
        _pause();
    }

    /**
     * @notice Unpause (admin only).
     */
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    /**
     * @notice Emergency withdrawal to a safe address (guardian only, bypasses daily limits).
     * @param to Safe destination address.
     * @param token Token to withdraw (address(0) for ETH).
     * @param amount Amount to withdraw.
     */
    function emergencyWithdraw(
        address to,
        address token,
        uint256 amount
    ) external onlyRole(GUARDIAN_ROLE) nonReentrant {
        if (to == address(0)) revert ZeroAddress();

        if (token == address(0)) {
            (bool success,) = to.call{value: amount}("");
            if (!success) revert EthTransferFailed();
        } else {
            IERC20(token).safeTransfer(to, amount);
        }

        emit EmergencyWithdrawal(to, token, amount);
    }

    // ==================== View Functions ====================

    /**
     * @notice Get the ETH balance of the treasury.
     */
    function ethBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * @notice Get the token balance of the treasury.
     * @param token The token address.
     */
    function tokenBalance(address token) external view returns (uint256) {
        return IERC20(token).balanceOf(address(this));
    }

    /**
     * @notice Get remaining daily withdrawal allowance for ETH.
     */
    function remainingDailyAllowance() external view returns (uint256) {
        if (block.timestamp >= withdrawWindowStart + 1 days) {
            return dailyWithdrawLimit;
        }
        return dailyWithdrawLimit > dailyWithdrawn ? dailyWithdrawLimit - dailyWithdrawn : 0;
    }

    // ==================== Internal Functions ====================

    /**
     * @dev Check and update daily withdrawal limits.
     */
    function _checkAndUpdateDailyLimit(address token, uint256 amount) internal {
        // Reset window if 24 hours have passed
        if (block.timestamp >= withdrawWindowStart + 1 days) {
            withdrawWindowStart = block.timestamp;
            dailyWithdrawn = 0;
            // Note: token limits would need individual reset logic in production
        }

        if (token == address(0)) {
            if (dailyWithdrawLimit > 0) {
                uint256 remaining = dailyWithdrawLimit - dailyWithdrawn;
                if (amount > remaining) revert DailyLimitExceeded(amount, remaining);
                dailyWithdrawn += amount;
            }
        } else {
            uint256 limit = tokenDailyLimits[token];
            if (limit > 0) {
                uint256 withdrawn = tokenDailyWithdrawn[token];
                uint256 remaining = limit > withdrawn ? limit - withdrawn : 0;
                if (amount > remaining) revert DailyLimitExceeded(amount, remaining);
                tokenDailyWithdrawn[token] += amount;
            }
        }
    }

    /// @notice Allow contract to receive ETH
    receive() external payable {
        if (msg.value > 0) {
            totalFeesCollected += msg.value;
            emit FundsDeposited(msg.sender, address(0), msg.value);
        }
    }
}
