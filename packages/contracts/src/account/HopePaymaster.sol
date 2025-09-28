// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IPaymaster, PackedUserOperation, IEntryPoint} from "@openzeppelin/contracts/interfaces/draft-IERC4337.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {ERC4337Utils} from "@openzeppelin/contracts/account/utils/draft-ERC4337Utils.sol";

/**
 * @title HopePaymaster
 * @author HopeDAO Team
 * @notice Verifying Paymaster that sponsors gas fees for HopeDAO users.
 * @dev Enables gasless transactions for new users to lower the Web3 onboarding barrier.
 *      Uses a trusted verifier (backend signer) to approve which UserOperations to sponsor.
 *
 *      Sponsorship controls:
 *      - Per-user daily spending limit
 *      - Global daily spending budget
 *      - Trusted verifier signature required
 *      - Pausable for emergency
 *
 *      The platform covers gas costs initially. As users become familiar with Web3,
 *      they can transition to paying their own gas fees.
 */
contract HopePaymaster is IPaymaster, Ownable, Pausable {
    using MessageHashUtils for bytes32;
    using ECDSA for bytes32;

    // ==================== Constants ====================

    /// @notice ERC-4337 EntryPoint v0.8 (canonical on all chains)
    IEntryPoint public immutable ENTRY_POINT;

    // ==================== State ====================

    /// @notice Trusted backend signer that authorizes gas sponsorship
    address public verifier;

    /// @notice Maximum gas cost sponsored per user per day (in wei)
    uint256 public userDailyLimit;

    /// @notice Maximum total gas cost sponsored globally per day (in wei)
    uint256 public globalDailyLimit;

    /// @notice Tracks daily spending per user: user => day => amount spent
    mapping(address => mapping(uint256 => uint256)) public userDailySpent;

    /// @notice Tracks global daily spending: day => amount spent
    mapping(uint256 => uint256) public globalDailySpent;

    // ==================== Events ====================

    /// @notice Emitted when gas is sponsored for a user
    event GasSponsored(address indexed user, uint256 actualGasCost);

    /// @notice Emitted when the verifier address is updated
    event VerifierUpdated(address indexed oldVerifier, address indexed newVerifier);

    /// @notice Emitted when spending limits are updated
    event LimitsUpdated(uint256 userDailyLimit, uint256 globalDailyLimit);

    /// @notice Emitted when the owner deposits funds into the EntryPoint
    event Deposited(uint256 amount);

    /// @notice Emitted when the owner withdraws funds from the EntryPoint
    event Withdrawn(address indexed to, uint256 amount);

    // ==================== Errors ====================

    /// @notice Thrown when the caller is not the EntryPoint
    error OnlyEntryPoint();

    /// @notice Thrown when providing a zero address
    error ZeroAddress();

    /// @notice Thrown when the user exceeds their daily sponsored gas limit
    error UserDailyLimitExceeded();

    /// @notice Thrown when the global daily sponsored gas budget is exceeded
    error GlobalDailyLimitExceeded();

    /// @notice Thrown when the verifier signature is invalid
    error InvalidSignature();

    // ==================== Modifiers ====================

    modifier onlyEntryPoint() {
        if (msg.sender != address(ENTRY_POINT)) revert OnlyEntryPoint();
        _;
    }

    // ==================== Constructor ====================

    /**
     * @notice Deploys the HopePaymaster.
     * @param entryPoint_ The ERC-4337 EntryPoint contract address.
     * @param owner_ The admin that can configure limits and withdraw.
     * @param verifier_ The trusted backend signer for sponsorship approvals.
     * @param userDailyLimit_ Initial per-user daily gas limit (wei).
     * @param globalDailyLimit_ Initial global daily gas budget (wei).
     */
    constructor(
        address entryPoint_,
        address owner_,
        address verifier_,
        uint256 userDailyLimit_,
        uint256 globalDailyLimit_
    ) Ownable(owner_) {
        if (entryPoint_ == address(0) || verifier_ == address(0)) revert ZeroAddress();

        ENTRY_POINT = IEntryPoint(entryPoint_);
        verifier = verifier_;
        userDailyLimit = userDailyLimit_;
        globalDailyLimit = globalDailyLimit_;
    }

    // ==================== IPaymaster Implementation ====================

    /**
     * @notice Validates whether a UserOperation should be sponsored.
     * @dev Checks: not paused, valid verifier signature, within daily limits.
     *      The paymasterAndData field must contain: [paymaster address (20B)] + [signature (65B)]
     * @param userOp The user operation to validate.
     * @param userOpHash The hash of the user operation.
     * @param maxCost The maximum gas cost that would be charged.
     * @return context Encoded context (user address) passed to postOp.
     * @return validationData 0 on success, 1 on failure.
     */
    function validatePaymasterUserOp(
        PackedUserOperation calldata userOp,
        bytes32 userOpHash,
        uint256 maxCost
    ) external onlyEntryPoint whenNotPaused returns (bytes memory context, uint256 validationData) {
        address user = userOp.sender;
        uint256 today = block.timestamp / 1 days;

        // Check per-user daily limit
        if (userDailySpent[user][today] + maxCost > userDailyLimit) {
            return ("", ERC4337Utils.SIG_VALIDATION_FAILED);
        }

        // Check global daily limit
        if (globalDailySpent[today] + maxCost > globalDailyLimit) {
            return ("", ERC4337Utils.SIG_VALIDATION_FAILED);
        }

        // Verify the backend signer approved this UserOp
        // paymasterAndData layout: [paymaster address 20B] | [signature 65B]
        bytes calldata paymasterSignature = userOp.paymasterAndData[20:85];
        bytes32 signedHash = keccak256(
            abi.encodePacked(userOpHash, block.chainid, address(this))
        ).toEthSignedMessageHash();

        address recovered = signedHash.recover(paymasterSignature);
        if (recovered != verifier) {
            return ("", ERC4337Utils.SIG_VALIDATION_FAILED);
        }

        // Pre-charge the limits (actual cost may differ; adjusted in postOp)
        userDailySpent[user][today] += maxCost;
        globalDailySpent[today] += maxCost;

        // Pass user and pre-charged cost as context for postOp refund
        return (abi.encode(user, today, maxCost), ERC4337Utils.SIG_VALIDATION_SUCCESS);
    }

    /**
     * @notice Called after UserOperation execution to adjust actual spending.
     * @dev Refunds the difference between pre-charged maxCost and actualGasCost.
     * @param context The context returned by validatePaymasterUserOp.
     * @param actualGasCost The actual gas cost incurred by the operation.
     * @param actualUserOpFeePerGas The actual gas price paid.
     */
    function postOp(
        PostOpMode,
        bytes calldata context,
        uint256 actualGasCost,
        uint256 actualUserOpFeePerGas
    ) external onlyEntryPoint {
        (address user, uint256 day, uint256 preCharged) = abi.decode(context, (address, uint256, uint256));

        // Refund the overcharged amount
        uint256 refund = preCharged - actualGasCost;
        if (refund > 0) {
            userDailySpent[user][day] -= refund;
            globalDailySpent[day] -= refund;
        }

        emit GasSponsored(user, actualGasCost);
    }

    // ==================== Admin Functions ====================

    /**
     * @notice Updates the trusted verifier address.
     * @param newVerifier The new backend signer address.
     */
    function setVerifier(address newVerifier) external onlyOwner {
        if (newVerifier == address(0)) revert ZeroAddress();
        address old = verifier;
        verifier = newVerifier;
        emit VerifierUpdated(old, newVerifier);
    }

    /**
     * @notice Updates spending limits.
     * @param newUserDailyLimit New per-user daily gas limit.
     * @param newGlobalDailyLimit New global daily gas budget.
     */
    function setLimits(uint256 newUserDailyLimit, uint256 newGlobalDailyLimit) external onlyOwner {
        userDailyLimit = newUserDailyLimit;
        globalDailyLimit = newGlobalDailyLimit;
        emit LimitsUpdated(newUserDailyLimit, newGlobalDailyLimit);
    }

    /**
     * @notice Deposits ETH into the EntryPoint to fund gas sponsorship.
     */
    function deposit() external payable onlyOwner {
        ENTRY_POINT.depositTo{value: msg.value}(address(this));
        emit Deposited(msg.value);
    }

    /**
     * @notice Withdraws excess funds from the EntryPoint.
     * @param to The recipient of the withdrawal.
     * @param amount The amount to withdraw.
     */
    function withdrawFromEntryPoint(address payable to, uint256 amount) external onlyOwner {
        ENTRY_POINT.withdrawTo(to, amount);
        emit Withdrawn(to, amount);
    }

    /// @notice Emergency pause — blocks all new sponsorships
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Resume sponsorships after emergency
    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Allow receiving ETH to fund the paymaster
    receive() external payable {}
}
