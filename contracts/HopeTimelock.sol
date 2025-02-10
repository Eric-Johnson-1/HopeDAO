// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/governance/TimelockController.sol";

contract HopeTimelock is TimelockController {
    uint256 public constant DEFAULT_DELAY = 2 days;
    constructor(address[] memory proposers, address[] memory executors, address admin)
        TimelockController(DEFAULT_DELAY, proposers, executors, admin) {}
}
