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

}
