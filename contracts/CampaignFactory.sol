// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "./Campaign.sol";

contract CampaignFactory is Ownable, Pausable {
    address public treasury;
    uint256 public feeRate;
    mapping(address => bool) public campaigns;
    address[] public allCampaigns;

    event CampaignCreated(address indexed campaign, address indexed creator);
    error InvalidTreasury();
    error InvalidFeeRate();
    error InvalidGoal();
    error InvalidDeadline();

    constructor(address _owner, address _treasury, uint256 _feeRate) Ownable(_owner) {
        if (_treasury == address(0)) revert InvalidTreasury();
        if (_feeRate > 1000) revert InvalidFeeRate();
        treasury = _treasury;
        feeRate = _feeRate;
    }

    function createCampaign(uint256 goal, uint256 deadline, string memory uri) external whenNotPaused returns (address) {
        if (goal == 0) revert InvalidGoal();
        if (deadline <= block.timestamp) revert InvalidDeadline();
        Campaign c = new Campaign(msg.sender, goal, deadline, uri);
        campaigns[address(c)] = true;
        allCampaigns.push(address(c));
        emit CampaignCreated(address(c), msg.sender);
        return address(c);
    }

    function getCampaignCount() external view returns (uint256) { return allCampaigns.length; }
}
