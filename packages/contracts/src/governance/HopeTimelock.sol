// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {TimelockController} from "@openzeppelin/contracts/governance/TimelockController.sol";

/**
 * @title HopeTimelock
 * @author HopeDAO Team
 * @notice TimelockController for the HopeDAO governance system.
 * @dev Enforces a 48-hour delay between proposal approval and execution,
 *      giving the community time to react to potentially malicious proposals
 *      (e.g., exit the protocol, raise concerns).
 *
 *      Roles:
 *      - PROPOSER_ROLE: The HopeGovernor contract (can queue operations)
 *      - EXECUTOR_ROLE: Open to anyone (triggered after delay)
 *      - CANCELLER_ROLE: Guardian multisig (can cancel queued operations)
 *      - DEFAULT_ADMIN_ROLE: The Timelock itself (self-administered)
 */
contract HopeTimelock is TimelockController {
    /// @notice Default timelock delay: 48 hours
    uint256 public constant DEFAULT_DELAY = 2 days;

    /**
     * @notice Deploys the HopeTimelock.
     * @param proposers Array of addresses that can propose (typically just the Governor).
     * @param executors Array of addresses that can execute (use address(0) for open execution).
     * @param admin The initial admin address (typically set to address(0) for self-administration).
     */
    constructor(
        address[] memory proposers,
        address[] memory executors,
        address admin
    ) TimelockController(DEFAULT_DELAY, proposers, executors, admin) {}
}
