// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Campaign is ReentrancyGuard {
    address public creator;
    uint256 public goalAmount;
    uint256 public totalRaised;
    uint256 public deadline;
    string public metadataURI;
    bool public cancelled;
    mapping(address => uint256) public donations;
    address[] public donors;

    error OnlyCreator();
    error ZeroAmount();
    error CampaignExpired();

    modifier onlyCreator() { if (msg.sender != creator) revert OnlyCreator(); _; }

    constructor(address _creator, uint256 _goal, uint256 _deadline, string memory _uri) {
        creator = _creator;
        goalAmount = _goal;
        deadline = _deadline;
        metadataURI = _uri;
    }

    function donate() external payable nonReentrant {
        if (msg.value == 0) revert ZeroAmount();
        if (block.timestamp > deadline) revert CampaignExpired();
        donations[msg.sender] += msg.value;
        totalRaised += msg.value;
    }
}
