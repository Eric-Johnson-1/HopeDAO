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

    event VerifierRegistered(address indexed verifier, uint256 stakeAmount);
    event VerifierStakeIncreased(address indexed verifier, uint256 additionalStake, uint256 totalStake);
    event VerifierUnstakeRequested(address indexed verifier, uint256 unlockTime);
    event VerifierUnstaked(address indexed verifier, uint256 amount);
    event VerifierSlashed(address indexed verifier, uint256 amount, uint256 remainingStake);
    event VerifierRewarded(address indexed verifier, uint256 amount);
    event VerifierDeactivated(address indexed verifier, string reason);
    event VerificationSubmitted(address indexed verifier, uint256 indexed campaignId, bool approved);
    event ReputationUpdated(address indexed verifier, uint256 oldReputation, uint256 newReputation);

    // ==================== Errors ====================

    error AlreadyRegistered();
    error NotRegistered();
    error InsufficientStake(uint256 provided, uint256 required);
    error VerifierNotActive();
    error UnstakeCooldownNotMet(uint256 unlockTime);
    error NoUnstakeRequest();
    error ZeroAmount();
    error BelowMinStakeAfterSlash();

    // ==================== Constructor ====================

    /**
     * @notice Deploys the VerifierRegistry.
     * @param _hopeToken The HOPE token contract address.
     * @param admin The governance admin address.
     */
    constructor(IERC20 _hopeToken, address admin) {
        hopeToken = _hopeToken;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(GOVERNANCE_ROLE, admin);
    }

    // ==================== Registration ====================

    /**
     * @notice Register as a verifier by staking HOPE tokens.
     * @param amount Amount of HOPE to stake (must be ≥ MIN_STAKE).
     */
    function register(uint256 amount) external nonReentrant {
        if (verifiers[msg.sender].isActive) revert AlreadyRegistered();
        if (amount < MIN_STAKE) revert InsufficientStake(amount, MIN_STAKE);

        hopeToken.safeTransferFrom(msg.sender, address(this), amount);

        verifiers[msg.sender] = Verifier({
            staked: amount,
            reputation: VerificationLib.MAX_REPUTATION / 2, // Start at 50% reputation
            totalVerified: 0,
            correctCount: 0,
            joinedAt: uint64(block.timestamp),
            unstakeRequestAt: 0,
            isActive: true
        });

        // Add to active verifiers list
        _activeVerifierIndex[msg.sender] = activeVerifiers.length;
        activeVerifiers.push(msg.sender);
        activeVerifierCount++;
        totalStaked += amount;

        emit VerifierRegistered(msg.sender, amount);
    }

    /**
     * @notice Increase stake as an existing verifier.
     * @param amount Additional HOPE to stake.
     */
    function increaseStake(uint256 amount) external nonReentrant {
        if (!verifiers[msg.sender].isActive) revert VerifierNotActive();
        if (amount == 0) revert ZeroAmount();

        hopeToken.safeTransferFrom(msg.sender, address(this), amount);
        verifiers[msg.sender].staked += amount;
        totalStaked += amount;

        emit VerifierStakeIncreased(msg.sender, amount, verifiers[msg.sender].staked);
    }

    /**
     * @notice Request to unstake and leave the verifier set.
     *         Starts a 7-day cooldown period.
     */
    function requestUnstake() external {
        Verifier storage v = verifiers[msg.sender];
        if (!v.isActive) revert VerifierNotActive();

        v.unstakeRequestAt = uint64(block.timestamp);
        emit VerifierUnstakeRequested(msg.sender, block.timestamp + UNSTAKE_COOLDOWN);
    }

    /**
     * @notice Complete unstaking after cooldown period.
     */
    function unstake() external nonReentrant {
        Verifier storage v = verifiers[msg.sender];
        if (v.unstakeRequestAt == 0) revert NoUnstakeRequest();
        if (block.timestamp < v.unstakeRequestAt + UNSTAKE_COOLDOWN) {
            revert UnstakeCooldownNotMet(v.unstakeRequestAt + UNSTAKE_COOLDOWN);
        }

        uint256 amount = v.staked;
        v.staked = 0;
        v.isActive = false;
        v.unstakeRequestAt = 0;

        // Remove from active verifiers list
        _removeActiveVerifier(msg.sender);
        totalStaked -= amount;

        hopeToken.safeTransfer(msg.sender, amount);

        emit VerifierUnstaked(msg.sender, amount);
    }

    // ==================== Governance Functions ====================

    /**
     * @notice Slash a verifier's stake for incorrect verification (governance only).
     * @param verifier The verifier address to slash.
     * @param amount Amount to slash.
     */
    function slash(address verifier, uint256 amount) external onlyRole(GOVERNANCE_ROLE) nonReentrant {
        Verifier storage v = verifiers[verifier];
        if (!v.isActive) revert VerifierNotActive();

        uint256 slashAmt = amount > v.staked ? v.staked : amount;
        v.staked -= slashAmt;
        totalStaked -= slashAmt;

        // Update reputation
        uint256 oldRep = v.reputation;
        v.reputation = VerificationLib.updateReputation(v.reputation, false);
        emit ReputationUpdated(verifier, oldRep, v.reputation);

        // Deactivate if below minimum stake
        if (v.staked < MIN_STAKE) {
            v.isActive = false;
            _removeActiveVerifier(verifier);
            emit VerifierDeactivated(verifier, "Below minimum stake after slashing");
        }

        // Transfer slashed tokens to treasury (caller should be governance/treasury)
        hopeToken.safeTransfer(msg.sender, slashAmt);

        emit VerifierSlashed(verifier, slashAmt, v.staked);
    }

    /**
     * @notice Reward a verifier for correct verification (governance only).
     * @param verifier The verifier address to reward.
     */
    function reward(address verifier) external onlyRole(GOVERNANCE_ROLE) {
        Verifier storage v = verifiers[verifier];
        if (!v.isActive) revert VerifierNotActive();

        v.correctCount++;
        v.totalVerified++;

        uint256 oldRep = v.reputation;
        v.reputation = VerificationLib.updateReputation(v.reputation, true);

        emit ReputationUpdated(verifier, oldRep, v.reputation);
        emit VerifierRewarded(verifier, VERIFICATION_REWARD);
    }

    // ==================== View Functions ====================

    /**
     * @notice Check if an address is an active verifier.
     */
    function isActiveVerifier(address addr) external view returns (bool) {
        return verifiers[addr].isActive;
    }

    /**
     * @notice Get a verifier's reputation score.
     */
    function getReputation(address verifier) external view returns (uint256) {
        return verifiers[verifier].reputation;
    }

    /**
     * @notice Get all active verifier addresses.
     */
    function getActiveVerifiers() external view returns (address[] memory) {
        return activeVerifiers;
    }

    // ==================== Internal Functions ====================

    /**
     * @dev Remove a verifier from the active verifiers array (swap and pop).
     */
    function _removeActiveVerifier(address verifier) internal {
        uint256 index = _activeVerifierIndex[verifier];
        uint256 lastIndex = activeVerifiers.length - 1;

        if (index != lastIndex) {
            address lastVerifier = activeVerifiers[lastIndex];
            activeVerifiers[index] = lastVerifier;
            _activeVerifierIndex[lastVerifier] = index;
        }

        activeVerifiers.pop();
        delete _activeVerifierIndex[verifier];
        activeVerifierCount--;
    }
}
