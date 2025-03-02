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

}
