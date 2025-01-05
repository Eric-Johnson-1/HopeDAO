// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

library CampaignLib {
    enum CampaignStatus { PendingReview, Active, Completed, Cancelled, Expired }
    enum MilestoneStatus { Pending, InProgress, Approved, Rejected }

    struct CampaignConfig {
        address creator;
        uint256 goalAmount;
        uint256 deadline;
        string metadataURI;
        uint256[] milestoneAmounts;
        string[] milestoneDescriptions;
    }

    struct Milestone {
        string description;
        uint256 targetAmount;
        uint256 releasedAmount;
        MilestoneStatus status;
    }
}
