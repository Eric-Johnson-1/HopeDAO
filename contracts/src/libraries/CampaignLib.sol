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
}
