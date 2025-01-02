// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Campaign is ReentrancyGuard {
    address public creator;
    uint256 public goalAmount;
    uint256 public totalRaised;
    uint256 public totalReleased;
    uint256 public deadline;
    string public metadataURI;
    bool public cancelled;
    mapping(address => uint256) public donations;
    address[] public donors;
    mapping(address => bool) private _hasDonated;

    event DonationReceived(address indexed donor, uint256 amount, uint256 totalRaised);
    error OnlyCreator();
    error ZeroAmount();
    error CampaignExpired();
    error CampaignNotActive();
    error GoalExceeded(uint256 amount, uint256 remaining);

    modifier onlyCreator() { if (msg.sender != creator) revert OnlyCreator(); _; }

    constructor(address _creator, uint256 _goal, uint256 _deadline, string memory _uri) {
        creator = _creator;
        goalAmount = _goal;
        deadline = _deadline;
        metadataURI = _uri;
    }

    function donate() external payable nonReentrant {
        if (cancelled) revert CampaignNotActive();
        if (block.timestamp > deadline) revert CampaignExpired();
        if (msg.value == 0) revert ZeroAmount();
        uint256 remaining = goalAmount - totalRaised;
        if (msg.value > remaining) revert GoalExceeded(msg.value, remaining);
        if (!_hasDonated[msg.sender]) { _hasDonated[msg.sender] = true; donors.push(msg.sender); }
        donations[msg.sender] += msg.value;
        totalRaised += msg.value;
        emit DonationReceived(msg.sender, msg.value, totalRaised);
    }

    function cancel() external onlyCreator { if (cancelled) revert CampaignNotActive(); cancelled = true; }
    function getDonorCount() external view returns (uint256) { return donors.length; }
    receive() external payable {}
}
