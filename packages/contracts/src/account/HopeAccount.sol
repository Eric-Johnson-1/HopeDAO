// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Account} from "@openzeppelin/contracts/account/Account.sol";
import {ERC7821} from "@openzeppelin/contracts/account/extensions/draft-ERC7821.sol";
import {SignerECDSA} from "@openzeppelin/contracts/utils/cryptography/signers/SignerECDSA.sol";
import {Initializable} from "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts/proxy/utils/UUPSUpgradeable.sol";
import {IERC1271} from "@openzeppelin/contracts/interfaces/IERC1271.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title HopeAccount
 * @author HopeDAO Team
 * @notice ERC-4337 Smart Account for the HopeDAO platform.
 * @dev Provides a user-friendly smart account with:
 *      - ECDSA signature validation (owner-controlled)
 *      - ERC-7821 batched execution (single-mode batch calls)
 *      - UUPS upgradeable proxy pattern
 *      - ERC-1271 signature validation for off-chain messages
 *      - Native ETH reception
 *
 *      This contract is deployed as a proxy via {HopeAccountFactory} using CREATE2
 *      for deterministic addressing. Users can interact with HopeDAO campaigns,
 *      governance proposals, and token operations through this account, with gas
 *      sponsored by {HopePaymaster}.
 */
contract HopeAccount is Account, SignerECDSA, ERC7821, UUPSUpgradeable, Initializable, IERC1271 {
    using MessageHashUtils for bytes32;

    // ==================== Events ====================

    /// @notice Emitted when the account is initialized with an owner
    event AccountInitialized(address indexed owner);

    // ==================== Errors ====================

    /// @notice Thrown when passing a zero address as owner
    error ZeroOwner();

    // ==================== Constructor ====================

    /**
     * @notice Lock the implementation contract to prevent direct initialization.
     * @dev Passes address(0) to SignerECDSA since the implementation is never used directly.
     *      Only proxies of this contract should be initialized.
     */
    constructor() SignerECDSA(address(0)) {
        _disableInitializers();
    }

    // ==================== Initialization ====================

    /**
     * @notice Initializes the smart account with an ECDSA owner.
     * @param owner_ The EOA address that controls this account.
     * @dev Can only be called once, typically by {HopeAccountFactory} during deployment.
     */
    function initialize(address owner_) external initializer {
        if (owner_ == address(0)) revert ZeroOwner();
        _setSigner(owner_);
        emit AccountInitialized(owner_);
    }

    // ==================== ERC-1271: Off-Chain Signature Validation ====================

    /**
     * @notice Validates an off-chain signature for this smart account (ERC-1271).
     * @param hash The hash of the signed message.
     * @param signature The ECDSA signature bytes.
     * @return magicValue `0x1626ba7e` if valid, `0xffffffff` otherwise.
     */
    function isValidSignature(bytes32 hash, bytes calldata signature) external view override returns (bytes4) {
        if (_rawSignatureValidation(hash.toEthSignedMessageHash(), signature)) {
            return IERC1271.isValidSignature.selector;
        }
        return bytes4(0xffffffff);
    }

    // ==================== ERC-7821: Execution Authorization ====================

    /**
     * @dev Authorize the EntryPoint and the account itself to perform batch executions.
     * @param caller The address attempting to execute.
     */
    function _erc7821AuthorizedExecutor(
        address caller,
        bytes32 mode,
        bytes calldata executionData
    ) internal view override returns (bool) {
        return caller == address(entryPoint()) || super._erc7821AuthorizedExecutor(caller, mode, executionData);
    }

    // ==================== UUPS Upgrade Authorization ====================

    /**
     * @dev Only the account itself (via EntryPoint) can authorize an upgrade.
     */
    function _authorizeUpgrade(address) internal override onlyEntryPointOrSelf {}

    // ==================== View Functions ====================

    /**
     * @notice Returns the current account owner.
     * @return The owner address that can sign operations for this account.
     */
    function owner() external view returns (address) {
        return signer();
    }
}
