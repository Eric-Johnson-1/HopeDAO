// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {Create2} from "@openzeppelin/contracts/utils/Create2.sol";
import {HopeAccount} from "./HopeAccount.sol";

/**
 * @title HopeAccountFactory
 * @author HopeDAO Team
 * @notice Factory contract for deploying {HopeAccount} proxies using CREATE2.
 * @dev Provides deterministic addressing — account addresses can be predicted before deployment.
 *      This allows users to receive funds at their smart account address even before the account
 *      contract is deployed on-chain, enabling a smoother onboarding experience.
 *
 *      The factory deploys ERC-1967 proxies pointing to a shared {HopeAccount} implementation,
 *      ensuring minimal gas cost per account deployment.
 */
contract HopeAccountFactory {
    /// @notice The HopeAccount implementation contract that all proxies delegate to
    HopeAccount public immutable accountImplementation;

    // ==================== Events ====================

    /// @notice Emitted when a new smart account is created
    event AccountCreated(address indexed account, address indexed owner, bytes32 salt);

    // ==================== Constructor ====================

    /**
     * @notice Deploys the factory with a fresh HopeAccount implementation.
     * @dev The implementation is a locked contract that cannot be initialized directly.
     */
    constructor() {
        accountImplementation = new HopeAccount();
    }

    // ==================== Account Deployment ====================

    /**
     * @notice Deploys a new HopeAccount proxy for the given owner.
     * @param owner The EOA address that will own and control the new smart account.
     * @param salt A unique salt for CREATE2 deterministic deployment.
     * @return account The address of the newly deployed smart account proxy.
     * @dev If the account already exists at the predicted address, returns the existing address.
     */
    function createAccount(address owner, bytes32 salt) external returns (HopeAccount account) {
        // Compute the CREATE2 salt incorporating the owner for uniqueness
        bytes32 combinedSalt = _combinedSalt(owner, salt);

        // Get the predicted address
        address predicted = getAddress(owner, salt);

        // If account already exists, return it
}
}
