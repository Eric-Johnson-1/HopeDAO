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

    /**
     * @notice Approve the campaign to start accepting donations (called by factory/DAO).
     */
    function approve() external onlyFactory onlyStatus(CampaignLib.CampaignStatus.PendingReview) {
        _updateStatus(CampaignLib.CampaignStatus.Active);
        // Set first milestone to in-progress
        if (milestones.length > 0) {
            milestones[0].status = CampaignLib.MilestoneStatus.InProgress;
        }
    }

    /**
     * @notice Donate to this campaign.
     * @param amount The amount to donate (ignored for ETH donations, uses msg.value).
     */
    function donate(uint256 amount) external payable nonReentrant whenNotPaused onlyStatus(CampaignLib.CampaignStatus.Active) {
        if (block.timestamp > deadline) revert CampaignExpired();

        uint256 donationAmount;

        if (paymentToken == address(0)) {
            // ETH donation
            if (msg.value == 0) revert ZeroAmount();
            donationAmount = msg.value;
        } else {
            // ERC-20 donation
            if (amount == 0) revert ZeroAmount();
            donationAmount = amount;
            IERC20(paymentToken).safeTransferFrom(msg.sender, address(this), donationAmount);
        }

        uint256 remaining = goalAmount - totalRaised;
        if (donationAmount > remaining) revert GoalExceeded(donationAmount, remaining);

        // Track donor
        if (!_hasDonated[msg.sender]) {
            _hasDonated[msg.sender] = true;
            donors.push(msg.sender);
        }
        donations[msg.sender] += donationAmount;
        totalRaised += donationAmount;

        emit DonationReceived(msg.sender, paymentToken, donationAmount, totalRaised);
    }

    /**
     * @notice Submit evidence for the current milestone (creator only).
     * @param evidenceHash IPFS hash of the evidence documents.
     */
    function submitMilestoneEvidence(bytes32 evidenceHash) external onlyCreator {
        if (status != CampaignLib.CampaignStatus.Active && status != CampaignLib.CampaignStatus.MilestoneReview) {
            revert InvalidStatus(status, CampaignLib.CampaignStatus.Active);
        }

        uint256 msId = currentMilestone;
        if (msId >= milestones.length) revert InvalidMilestone(msId);

        CampaignLib.Milestone storage ms = milestones[msId];
        if (ms.status != CampaignLib.MilestoneStatus.InProgress && ms.status != CampaignLib.MilestoneStatus.Rejected) {
            revert MilestoneNotPending();
        }

        ms.evidenceHash = evidenceHash;
        ms.status = CampaignLib.MilestoneStatus.UnderReview;
        _updateStatus(CampaignLib.CampaignStatus.MilestoneReview);

        emit MilestoneEvidenceSubmitted(msId, evidenceHash);
    }

    /**
     * @notice Approve a milestone and release its funds (called by factory after DAO vote).
     * @param milestoneId The milestone index to approve.
     */
    function approveMilestone(uint256 milestoneId) external onlyFactory nonReentrant {
        if (milestoneId >= milestones.length) revert InvalidMilestone(milestoneId);

        CampaignLib.Milestone storage ms = milestones[milestoneId];
        if (ms.status != CampaignLib.MilestoneStatus.UnderReview) revert MilestoneNotUnderReview();

        ms.status = CampaignLib.MilestoneStatus.Approved;

        // Calculate fee and net release amount
        uint256 releaseAmount = ms.targetAmount;
        uint256 fee = CampaignLib.calculateFee(releaseAmount, feeRate);
        uint256 netAmount = releaseAmount - fee;

        ms.releasedAmount = releaseAmount;
        totalReleased += releaseAmount;

        // Transfer funds
        _transferFunds(creator, netAmount);
        if (fee > 0) {
            _transferFunds(treasury, fee);
        }

        emit MilestoneApproved(milestoneId, releaseAmount);
        emit FundsReleased(creator, netAmount, fee);

        // Advance to next milestone or complete
        if (milestoneId + 1 < milestones.length) {
            currentMilestone = milestoneId + 1;
            milestones[milestoneId + 1].status = CampaignLib.MilestoneStatus.InProgress;
            _updateStatus(CampaignLib.CampaignStatus.Active);
        } else {
            _updateStatus(CampaignLib.CampaignStatus.Completed);
        }
    }

    /**
     * @notice Reject a milestone (called by factory after DAO vote).
     * @param milestoneId The milestone index to reject.
     */
    function rejectMilestone(uint256 milestoneId) external onlyFactory {
        if (milestoneId >= milestones.length) revert InvalidMilestone(milestoneId);

        CampaignLib.Milestone storage ms = milestones[milestoneId];
        if (ms.status != CampaignLib.MilestoneStatus.UnderReview) revert MilestoneNotUnderReview();

        ms.status = CampaignLib.MilestoneStatus.Rejected;
        // Reset to InProgress so creator can resubmit
        ms.evidenceHash = bytes32(0);
        _updateStatus(CampaignLib.CampaignStatus.Active);

        emit MilestoneRejected(milestoneId);
    }

    /**
     * @notice Cancel the campaign (called by factory, i.e., DAO governance).
     */
    function cancel() external onlyFactory {
        if (status == CampaignLib.CampaignStatus.Completed) {
            revert InvalidStatus(status, CampaignLib.CampaignStatus.Active);
        }
        _updateStatus(CampaignLib.CampaignStatus.Cancelled);
    }

    /**
     * @notice Mark campaign as expired if deadline has passed.
     */
    function markExpired() external {
        if (block.timestamp <= deadline) revert CampaignNotExpiredOrCancelled();
        if (status != CampaignLib.CampaignStatus.Active && status != CampaignLib.CampaignStatus.MilestoneReview) {
            revert InvalidStatus(status, CampaignLib.CampaignStatus.Active);
        }
        _updateStatus(CampaignLib.CampaignStatus.Expired);
    }

    /**
     * @notice Claim a refund (available when campaign is cancelled or expired).
     */
    function claimRefund() external nonReentrant {
        if (status != CampaignLib.CampaignStatus.Cancelled && status != CampaignLib.CampaignStatus.Expired) {
            revert CampaignNotExpiredOrCancelled();
        }
        if (refundClaimed[msg.sender]) revert RefundAlreadyClaimed();

        uint256 donorAmount = donations[msg.sender];
        if (donorAmount == 0) revert NoRefundAvailable();

        // Calculate refund proportional to unreleased funds
        uint256 unreleasedRatio = totalRaised > 0
            ? ((totalRaised - totalReleased) * 1e18) / totalRaised
            : 0;
        uint256 refundAmount = (donorAmount * unreleasedRatio) / 1e18;

        if (refundAmount == 0) revert NoRefundAvailable();

        refundClaimed[msg.sender] = true;
        _transferFunds(msg.sender, refundAmount);

        emit RefundClaimed(msg.sender, refundAmount);
    }

    // ==================== View Functions ====================

    /**
     * @notice Returns the total number of milestones.
     */
    function getMilestoneCount() external view returns (uint256) {
        return milestones.length;
    }

    /**
     * @notice Returns the total number of unique donors.
     */
    function getDonorCount() external view returns (uint256) {
        return donors.length;
    }

    /**
     * @notice Returns all milestone data.
     */
    function getAllMilestones() external view returns (CampaignLib.Milestone[] memory) {
        return milestones;
    }

    /**
     * @notice Returns the remaining amount needed to reach the goal.
     */
    function remainingAmount() external view returns (uint256) {
        return goalAmount > totalRaised ? goalAmount - totalRaised : 0;
    }

    /**
     * @notice Returns the fundraising progress as a percentage (basis points).
     */
    function progressBps() external view returns (uint256) {
        if (goalAmount == 0) return 0;
        return (totalRaised * 10_000) / goalAmount;
    }

    // ==================== Admin Functions ====================

    /**
     * @notice Update campaign metadata URI (creator or factory only).
     * @param _metadataURI New IPFS metadata URI.
     */
    function updateMetadata(string calldata _metadataURI) external {
        if (msg.sender != creator && msg.sender != factory) revert OnlyCreator();
        metadataURI = _metadataURI;
        emit MetadataUpdated(_metadataURI);
    }

    /**
     * @notice Pause the campaign (factory only, for emergencies).
     */
    function pause() external onlyFactory {
        _pause();
    }

    /**
     * @notice Unpause the campaign (factory only).
     */
    function unpause() external onlyFactory {
        _unpause();
    }

    // ==================== Internal Functions ====================

    /**
     * @dev Transfer funds (ETH or ERC-20) to a recipient.
     */
    function _transferFunds(address to, uint256 amount) internal {
        if (paymentToken == address(0)) {
            (bool success,) = to.call{value: amount}("");
            if (!success) revert EthTransferFailed();
        } else {
            IERC20(paymentToken).safeTransfer(to, amount);
        }
    }

    /**
     * @dev Update campaign status and emit event.
     */
    function _updateStatus(CampaignLib.CampaignStatus newStatus) internal {
        CampaignLib.CampaignStatus oldStatus = status;
        status = newStatus;
        emit CampaignStatusChanged(oldStatus, newStatus);
    }

    /// @notice Allow contract to receive ETH
    receive() external payable {}
}
