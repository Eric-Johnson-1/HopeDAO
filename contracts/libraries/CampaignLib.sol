// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

library CampaignLib {
    enum CampaignStatus { PendingReview, Active, Completed, Cancelled, Expired }
    enum MilestoneStatus { Pending, InProgress, Approved, Rejected }

    struct CampaignConfig {
        address creator; uint256 goalAmount; uint256 deadline;
        string metadataURI; uint256[] milestoneAmounts; string[] milestoneDescriptions;
    }
    struct Milestone {
        string description; uint256 targetAmount; uint256 releasedAmount; MilestoneStatus status;
    }

    function validateConfig(CampaignConfig memory config) internal view returns (bool) {
        if (config.creator == address(0) || config.goalAmount == 0) return false;
        if (config.deadline <= block.timestamp || bytes(config.metadataURI).length == 0) return false;
        uint256 n = config.milestoneAmounts.length;
        if (n == 0 || n != config.milestoneDescriptions.length) return false;
        uint256 total = 0;
        for (uint256 i = 0; i < n; i++) { if (config.milestoneAmounts[i] == 0) return false; total += config.milestoneAmounts[i]; }
        return total == config.goalAmount;
    }

    function calculateFee(uint256 amount, uint256 feeRate) internal pure returns (uint256) { return (amount * feeRate) / 10_000; }
}
