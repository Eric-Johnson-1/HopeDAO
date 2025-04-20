// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title CampaignLib
 * @author HopeDAO Team
 * @notice Shared data structures and utility functions for campaign contracts.
 */
library CampaignLib {
    // ==================== Enums ====================

    /// @notice Campaign lifecycle status
    enum CampaignStatus {
        PendingReview,   // Awaiting DAO review and approval
        Active,          // Accepting donations
        MilestoneReview, // A milestone is under review
        Completed,       // All milestones completed, funds fully distributed
        Cancelled,       // Cancelled by creator or DAO
        Expired          // Deadline passed without reaching goal
    }

    /// @notice Milestone lifecycle status
    enum MilestoneStatus {
        Pending,    // Not yet started
        InProgress, // Active, accepting evidence submission
        UnderReview,// Evidence submitted, awaiting DAO vote
        Approved,   // DAO approved, funds released
        Rejected    // DAO rejected the evidence
    }

    // ==================== Structs ====================

    /// @notice Configuration for creating a new campaign
    struct CampaignConfig {
        address creator;            // Campaign creator (beneficiary)
        address paymentToken;       // ERC-20 token for donations (address(0) for ETH)
        uint256 goalAmount;         // Total fundraising goal
        uint64 deadline;            // Campaign end timestamp
        string metadataURI;         // IPFS URI for campaign details (title, description, images)
        uint256[] milestoneAmounts; // Target amount for each milestone
        string[] milestoneDescriptions; // Description for each milestone
        uint64[] milestoneDeadlines;    // Deadline for each milestone
    }

    /// @notice On-chain state of a milestone
    struct Milestone {
        string description;        // Milestone description
        uint256 targetAmount;      // Amount to be released upon completion
        uint256 releasedAmount;    // Amount already released
        bytes32 evidenceHash;      // IPFS hash of evidence documents
        MilestoneStatus status;    // Current milestone status
        uint64 deadline;           // Milestone deadline timestamp
    }

    // ==================== Functions ====================

    /**
     * @notice Validates campaign configuration parameters.
     * @param config The campaign configuration to validate.
     * @return isValid True if all parameters are valid.
     */
    function validateConfig(CampaignConfig memory config) internal view returns (bool isValid) {
        // Basic validation
        if (config.creator == address(0)) return false;
        if (config.goalAmount == 0) return false;
        if (config.deadline <= block.timestamp) return false;
        if (bytes(config.metadataURI).length == 0) return false;

        // Milestone validation
        uint256 milestoneCount = config.milestoneAmounts.length;
        if (milestoneCount == 0) return false;
        if (milestoneCount != config.milestoneDescriptions.length) return false;
        if (milestoneCount != config.milestoneDeadlines.length) return false;

        // Sum of milestones must equal goal
        uint256 totalMilestoneAmount = 0;
        for (uint256 i = 0; i < milestoneCount; i++) {
            if (config.milestoneAmounts[i] == 0) return false;
            totalMilestoneAmount += config.milestoneAmounts[i];
        }
        if (totalMilestoneAmount != config.goalAmount) return false;

        return true;
    }

    /**
     * @notice Calculates the protocol fee for a given amount.
     * @param amount The amount to calculate the fee on.
     * @param feeRate The fee rate in basis points (e.g., 50 = 0.5%).
     * @return fee The calculated fee amount.
     */
    function calculateFee(uint256 amount, uint256 feeRate) internal pure returns (uint256 fee) {
        fee = (amount * feeRate) / 10_000;
    }
}
