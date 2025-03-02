// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {CampaignLib} from "../libraries/CampaignLib.sol";

/**
 * @title Campaign
 * @author HopeDAO Team
 * @notice Represents a single crowdfunding campaign with milestone-based fund release.
 * @dev Each campaign is deployed as a separate contract instance by CampaignFactory.
 *      Donations are held in escrow until milestones are verified and approved by the DAO.
 *      Supports both ETH and ERC-20 token donations.
 *
 *      Fund Flow:
 *      1. Donors deposit funds → held in this contract
 *      2. Creator submits milestone evidence → verified by verifiers
 *      3. DAO votes to release milestone funds → funds sent to creator
 *      4. If cancelled/expired → donors can claim refunds
 */
contract Campaign is ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // ==================== State Variables ====================

    /// @notice Unique campaign ID assigned by the factory
    uint256 public immutable campaignId;

    /// @notice Address of the CampaignFactory that created this campaign
    address public immutable factory;

    /// @notice Address of the campaign creator (beneficiary)
    address public creator;

    /// @notice ERC-20 token used for donations (address(0) means ETH-only)
    address public paymentToken;

    /// @notice Total fundraising goal
    uint256 public goalAmount;

    /// @notice Total amount raised so far
    uint256 public totalRaised;

    /// @notice Total amount released to the creator
    uint256 public totalReleased;

    /// @notice Campaign deadline timestamp
    uint64 public deadline;

    /// @notice Campaign metadata URI (IPFS hash of title, description, images, etc.)
    string public metadataURI;

    /// @notice Current campaign status
    CampaignLib.CampaignStatus public status;

    /// @notice Protocol fee rate in basis points (set by factory)
    uint256 public feeRate;

    /// @notice Address of the treasury to receive fees
    address public treasury;

    /// @notice Array of milestones for this campaign
    CampaignLib.Milestone[] public milestones;

    /// @notice Index of the currently active milestone
    uint256 public currentMilestone;

    /// @notice Mapping of donor address to total amount they donated
    mapping(address => uint256) public donations;

    /// @notice Array of all donor addresses (for refund iteration)
    address[] public donors;

    /// @notice Mapping to track if an address has already donated (for dedup in donors array)
    mapping(address => bool) private _hasDonated;

    /// @notice Mapping of donor address to whether they've claimed refund
    mapping(address => bool) public refundClaimed;

    // ==================== Events ====================

    event DonationReceived(address indexed donor, address indexed token, uint256 amount, uint256 totalRaised);
    event MilestoneEvidenceSubmitted(uint256 indexed milestoneId, bytes32 evidenceHash);
    event MilestoneApproved(uint256 indexed milestoneId, uint256 amount);
    event MilestoneRejected(uint256 indexed milestoneId);
    event FundsReleased(address indexed beneficiary, uint256 amount, uint256 fee);
    event RefundClaimed(address indexed donor, uint256 amount);
    event CampaignStatusChanged(CampaignLib.CampaignStatus indexed oldStatus, CampaignLib.CampaignStatus indexed newStatus);
    event MetadataUpdated(string newMetadataURI);

    // ==================== Errors ====================

    error OnlyFactory();
    error OnlyCreator();
    error InvalidStatus(CampaignLib.CampaignStatus current, CampaignLib.CampaignStatus required);
    error CampaignExpired();
    error CampaignNotExpiredOrCancelled();
    error GoalExceeded(uint256 amount, uint256 remaining);
    error ZeroAmount();
    error ZeroAddress();
    error InvalidMilestone(uint256 milestoneId);
    error MilestoneNotPending();
    error MilestoneNotUnderReview();
    error NoRefundAvailable();
    error RefundAlreadyClaimed();
    error WithdrawalTooLarge(uint256 requested, uint256 available);
    error EthTransferFailed();

    // ==================== Modifiers ====================

    modifier onlyFactory() {
        if (msg.sender != factory) revert OnlyFactory();
        _;
    }

    modifier onlyCreator() {
        if (msg.sender != creator) revert OnlyCreator();
        _;
    }

    modifier onlyStatus(CampaignLib.CampaignStatus required) {
        if (status != required) revert InvalidStatus(status, required);
        _;
    }

    // ==================== Constructor ====================

    /**
     * @notice Initializes a new campaign.
     * @param _campaignId Unique ID assigned by the factory.
     * @param _config Campaign configuration parameters.
     * @param _feeRate Protocol fee rate in basis points.
     * @param _treasury Address of the DAO treasury for fee collection.
     */
    constructor(
        uint256 _campaignId,
        CampaignLib.CampaignConfig memory _config,
        uint256 _feeRate,
        address _treasury
    ) {
        if (_treasury == address(0)) revert ZeroAddress();

        campaignId = _campaignId;
        factory = msg.sender;
        creator = _config.creator;
        paymentToken = _config.paymentToken;
        goalAmount = _config.goalAmount;
        deadline = _config.deadline;
        metadataURI = _config.metadataURI;
        feeRate = _feeRate;
        treasury = _treasury;
        status = CampaignLib.CampaignStatus.PendingReview;

        // Initialize milestones
        for (uint256 i = 0; i < _config.milestoneAmounts.length; i++) {
            milestones.push(
                CampaignLib.Milestone({
                    description: _config.milestoneDescriptions[i],
                    targetAmount: _config.milestoneAmounts[i],
                    releasedAmount: 0,
                    evidenceHash: bytes32(0),
                    status: CampaignLib.MilestoneStatus.Pending,
                    deadline: _config.milestoneDeadlines[i]
                })
            );
        }
    }

    // ==================== Core Functions ====================

}
