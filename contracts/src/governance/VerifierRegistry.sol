// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {VerificationLib} from "../libraries/VerificationLib.sol";

/**
 * @title VerifierRegistry
 * @author HopeDAO Team
 * @notice Registry for verification nodes that review campaign authenticity.
 * @dev Verifiers stake HOPE tokens to participate. They earn rewards for correct
 *      verifications and face slashing for incorrect ones. Reputation scores
 *      influence assignment weight and rewards.
 *
 *      Lifecycle:
 *      1. Apply: Stake ≥ 5,000 HOPE tokens
 *      2. Active: Randomly assigned to verify campaigns
 *      3. Verify: Submit verification report (approve/reject)
 *      4. Outcome: Reputation updated based on final DAO decision
 *      5. Exit: Unstake after cooldown period (7 days)
 */
contract VerifierRegistry is AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ==================== Constants ====================

    /// @notice Role for governance to manage verifier parameters
    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");

    /// @notice Minimum stake to become a verifier (5,000 HOPE)
    uint256 public constant MIN_STAKE = 5_000e18;

    /// @notice Unstaking cooldown period (7 days)
    uint256 public constant UNSTAKE_COOLDOWN = 7 days;

    /// @notice Reward per successful verification (100 HOPE)
    uint256 public constant VERIFICATION_REWARD = 100e18;

    /// @notice Slash amount for incorrect verification (500 HOPE)
    uint256 public constant SLASH_AMOUNT = 500e18;

    /// @notice Number of verifiers assigned per campaign
    uint256 public constant VERIFIERS_PER_CAMPAIGN = 3;

    // ==================== State Variables ====================

    /// @notice The HOPE governance token contract
    IERC20 public immutable hopeToken;

    /// @notice Verifier data structure
    struct Verifier {
        uint256 staked;          // Total staked amount
        uint256 reputation;      // Reputation score (0-10,000)
        uint256 totalVerified;   // Total campaigns verified
        uint256 correctCount;    // Number of correct verifications
        uint64 joinedAt;         // Timestamp when joined
        uint64 unstakeRequestAt; // Timestamp of unstake request (0 if none)
        bool isActive;           // Whether currently active
    }

    /// @notice Mapping of address to verifier data
    mapping(address => Verifier) public verifiers;

    /// @notice Array of all active verifier addresses
    address[] public activeVerifiers;

    /// @notice Mapping for quick lookup of active verifier index
    mapping(address => uint256) private _activeVerifierIndex;

    /// @notice Total number of active verifiers
    uint256 public activeVerifierCount;

    /// @notice Total staked tokens across all verifiers
    uint256 public totalStaked;

    // ==================== Events ====================

}
