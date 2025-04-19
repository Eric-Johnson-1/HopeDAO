// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {Campaign} from "./Campaign.sol";
import {CampaignLib} from "../libraries/CampaignLib.sol";

/**
 * @title CampaignFactory
 * @author HopeDAO Team
 * @notice Factory contract for creating and managing Campaign instances.
 * @dev Deploys new Campaign contracts as separate instances. Manages global
 *      protocol parameters like fee rates and interacts with the governance
 *      system for campaign approvals and milestone decisions.
 */
contract CampaignFactory is Ownable, Pausable {
    // ==================== State Variables ====================

    /// @notice Auto-incrementing campaign ID counter
    uint256 public campaignCount;

    /// @notice Protocol fee rate in basis points (e.g., 50 = 0.5%)
    uint256 public feeRate;

    /// @notice Maximum allowed fee rate (200 = 2%)
    uint256 public constant MAX_FEE_RATE = 200;

    /// @notice Address of the DAO treasury
    address public treasury;

    /// @notice Address of the DonationReceipt contract
    address public donationReceipt;

    /// @notice Mapping of campaign ID to Campaign contract address
    mapping(uint256 => address) public campaigns;

    /// @notice Mapping tracking addresses authorized to manage campaigns (governance/guardian)
    mapping(address => bool) public operators;

    /// @notice Mapping of creator address to their campaign IDs
    mapping(address => uint256[]) public creatorCampaigns;

    // ==================== Events ====================

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed campaignAddress,
        address indexed creator,
        uint256 goalAmount,
        address paymentToken
    );
    event CampaignApproved(uint256 indexed campaignId);
    event CampaignCancelled(uint256 indexed campaignId);
    event MilestoneApproved(uint256 indexed campaignId, uint256 indexed milestoneId);
    event MilestoneRejected(uint256 indexed campaignId, uint256 indexed milestoneId);
    event FeeRateUpdated(uint256 oldRate, uint256 newRate);
    event TreasuryUpdated(address oldTreasury, address newTreasury);
    event OperatorUpdated(address indexed operator, bool status);
    event DonationReceiptUpdated(address oldReceipt, address newReceipt);

    // ==================== Errors ====================

    error InvalidFeeRate(uint256 rate, uint256 maxRate);
    error ZeroAddress();
    error InvalidCampaign(uint256 campaignId);
    error NotOperator();
    error InvalidConfig();

    // ==================== Modifiers ====================

    modifier onlyOperator() {
        if (!operators[msg.sender] && msg.sender != owner()) revert NotOperator();
        _;
    }

    // ==================== Constructor ====================

    /**
     * @notice Deploys the CampaignFactory.
     * @param _owner The initial owner (DAO timelock or multisig).
     * @param _treasury The DAO treasury address.
     * @param _feeRate Initial protocol fee rate in basis points.
     */
    constructor(address _owner, address _treasury, uint256 _feeRate) Ownable(_owner) {
        if (_treasury == address(0)) revert ZeroAddress();
        if (_feeRate > MAX_FEE_RATE) revert InvalidFeeRate(_feeRate, MAX_FEE_RATE);

        treasury = _treasury;
        feeRate = _feeRate;
    }

    // ==================== Campaign Lifecycle ====================

    /**
     * @notice Creates a new crowdfunding campaign.
     * @param config The campaign configuration parameters.
     * @return campaignId The unique ID of the created campaign.
     * @return campaignAddress The deployed Campaign contract address.
     */
    function createCampaign(
        CampaignLib.CampaignConfig memory config
    ) external whenNotPaused returns (uint256, address) {
        // Validate configuration
        if (!CampaignLib.validateConfig(config)) revert InvalidConfig();

        // Set creator to msg.sender
        config.creator = msg.sender;

        uint256 newId = campaignCount++;

        // Deploy a new Campaign contract
        Campaign campaign = new Campaign(newId, config, feeRate, treasury);
        address campaignAddress = address(campaign);

        campaigns[newId] = campaignAddress;
        creatorCampaigns[msg.sender].push(newId);

        emit CampaignCreated(newId, campaignAddress, msg.sender, config.goalAmount, config.paymentToken);

        return (newId, campaignAddress);
    }

    /**
     * @notice Approve a pending campaign to start accepting donations.
     * @param _campaignId The campaign ID to approve.
     */
    function approveCampaign(uint256 _campaignId) external onlyOperator {
        address campaignAddr = _getCampaignAddress(_campaignId);
        Campaign(payable(campaignAddr)).approve();
        emit CampaignApproved(_campaignId);
    }

    /**
     * @notice Approve a milestone and release its funds.
     * @param _campaignId The campaign ID.
     * @param milestoneId The milestone index.
     */
    function approveMilestone(uint256 _campaignId, uint256 milestoneId) external onlyOperator {
        address campaignAddr = _getCampaignAddress(_campaignId);
        Campaign(payable(campaignAddr)).approveMilestone(milestoneId);
        emit MilestoneApproved(_campaignId, milestoneId);
    }

    /**
     * @notice Reject a milestone.
     * @param _campaignId The campaign ID.
     * @param milestoneId The milestone index.
     */
    function rejectMilestone(uint256 _campaignId, uint256 milestoneId) external onlyOperator {
        address campaignAddr = _getCampaignAddress(_campaignId);
        Campaign(payable(campaignAddr)).rejectMilestone(milestoneId);
        emit MilestoneRejected(_campaignId, milestoneId);
    }

    /**
     * @notice Cancel a campaign.
     * @param _campaignId The campaign ID.
     */
    function cancelCampaign(uint256 _campaignId) external onlyOperator {
        address campaignAddr = _getCampaignAddress(_campaignId);
        Campaign(payable(campaignAddr)).cancel();
        emit CampaignCancelled(_campaignId);
    }

    /**
     * @notice Pause a specific campaign (emergency).
     * @param _campaignId The campaign ID.
     */
    function pauseCampaign(uint256 _campaignId) external onlyOperator {
        address campaignAddr = _getCampaignAddress(_campaignId);
        Campaign(payable(campaignAddr)).pause();
    }

    /**
     * @notice Unpause a specific campaign.
     * @param _campaignId The campaign ID.
     */
    function unpauseCampaign(uint256 _campaignId) external onlyOperator {
        address campaignAddr = _getCampaignAddress(_campaignId);
        Campaign(payable(campaignAddr)).unpause();
    }

    // ==================== Admin Functions ====================

    /**
     * @notice Update the protocol fee rate.
     * @param newFeeRate New fee rate in basis points.
     */
    function setFeeRate(uint256 newFeeRate) external onlyOwner {
        if (newFeeRate > MAX_FEE_RATE) revert InvalidFeeRate(newFeeRate, MAX_FEE_RATE);
        uint256 oldRate = feeRate;
        feeRate = newFeeRate;
        emit FeeRateUpdated(oldRate, newFeeRate);
    }

    /**
     * @notice Update the treasury address.
     * @param newTreasury New treasury address.
     */
    function setTreasury(address newTreasury) external onlyOwner {
        if (newTreasury == address(0)) revert ZeroAddress();
        address oldTreasury = treasury;
        treasury = newTreasury;
        emit TreasuryUpdated(oldTreasury, newTreasury);
    }

    /**
     * @notice Add or remove an operator.
     * @param operator The operator address.
     * @param _status True to add, false to remove.
     */
    function setOperator(address operator, bool _status) external onlyOwner {
        if (operator == address(0)) revert ZeroAddress();
        operators[operator] = _status;
        emit OperatorUpdated(operator, _status);
    }

    /**
     * @notice Update donation receipt contract address.
     * @param _donationReceipt New DonationReceipt address.
     */
    function setDonationReceipt(address _donationReceipt) external onlyOwner {
        address oldReceipt = donationReceipt;
        donationReceipt = _donationReceipt;
        emit DonationReceiptUpdated(oldReceipt, _donationReceipt);
    }

    /**
     * @notice Pause all new campaign creation.
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause campaign creation.
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    // ==================== View Functions ====================

    /**
     * @notice Get campaigns created by a specific address.
     * @param _creator The creator address.
     * @return campaignIds Array of campaign IDs.
     */
    function getCreatorCampaigns(address _creator) external view returns (uint256[] memory) {
        return creatorCampaigns[_creator];
    }

    /**
     * @notice Get the campaign contract address for a given ID.
     * @param _campaignId The campaign ID.
     * @return The Campaign contract address.
     */
    function getCampaignAddress(uint256 _campaignId) external view returns (address) {
        return _getCampaignAddress(_campaignId);
    }

    // ==================== Internal Functions ====================

    function _getCampaignAddress(uint256 _campaignId) internal view returns (address) {
        address campaignAddr = campaigns[_campaignId];
        if (campaignAddr == address(0)) revert InvalidCampaign(_campaignId);
        return campaignAddr;
    }
}
