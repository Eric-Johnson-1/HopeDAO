// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {Campaign} from "../../src/core/Campaign.sol";
import {CampaignFactory} from "../../src/core/CampaignFactory.sol";
import {Treasury} from "../../src/core/Treasury.sol";
import {CampaignLib} from "../../src/libraries/CampaignLib.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @dev Simple ERC-20 mock for testing token-based campaigns.
contract MockERC20 is ERC20 {
    constructor() ERC20("Mock USDC", "USDC") {
        _mint(msg.sender, 1_000_000e18);
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

/**
 * @title CampaignTest
 * @notice Comprehensive tests for Campaign and CampaignFactory contracts.
 *         Covers ETH + ERC-20 donations, full milestone lifecycle, refunds,
 *         events, access control, edge cases, and fuzz testing.
 */
contract CampaignTest is Test {
    CampaignFactory public factory;
    Treasury public treasury;
    MockERC20 public mockToken;

    address public owner;
    address public guardian;
    address public creator;
    address public donor1;
    address public donor2;
    address public donor3;

    uint256 constant GOAL = 30_000 ether;
    uint64 constant DURATION = 30 days;

    function setUp() public {
        owner = makeAddr("owner");
        guardian = makeAddr("guardian");
        creator = makeAddr("creator");
        donor1 = makeAddr("donor1");
        donor2 = makeAddr("donor2");
        donor3 = makeAddr("donor3");

        // Deploy mock ERC-20 token
        mockToken = new MockERC20();

        // Deploy treasury
        vm.prank(owner);
        treasury = new Treasury(owner, guardian, 1000 ether);

        // Deploy factory
        vm.prank(owner);
        factory = new CampaignFactory(owner, address(treasury), 50); // 0.5% fee

        // Set owner as operator
        vm.prank(owner);
        factory.setOperator(owner, true);

        // Fund donors with ETH
        vm.deal(donor1, 100_000 ether);
        vm.deal(donor2, 100_000 ether);
        vm.deal(donor3, 100_000 ether);

        // Fund donors with mock tokens
        mockToken.mint(donor1, 100_000 ether);
        mockToken.mint(donor2, 100_000 ether);
    }

    // ==================== Helpers ====================

    function _createDefaultCampaign() internal returns (uint256 campaignId, address campaignAddr) {
        uint256[] memory milestoneAmounts = new uint256[](3);
        milestoneAmounts[0] = 5_000 ether;
        milestoneAmounts[1] = 20_000 ether;
        milestoneAmounts[2] = 5_000 ether;

        string[] memory milestoneDescriptions = new string[](3);
        milestoneDescriptions[0] = "Initial treatment cost";
        milestoneDescriptions[1] = "Surgery cost";
        milestoneDescriptions[2] = "Recovery cost";

        uint64[] memory milestoneDeadlines = new uint64[](3);
        milestoneDeadlines[0] = uint64(block.timestamp + 10 days);
        milestoneDeadlines[1] = uint64(block.timestamp + 20 days);
        milestoneDeadlines[2] = uint64(block.timestamp + 30 days);

        CampaignLib.CampaignConfig memory config = CampaignLib.CampaignConfig({
            creator: creator,
            paymentToken: address(0), // ETH
            goalAmount: GOAL,
            deadline: uint64(block.timestamp + DURATION),
            metadataURI: "ipfs://QmTestCampaign",
            milestoneAmounts: milestoneAmounts,
            milestoneDescriptions: milestoneDescriptions,
            milestoneDeadlines: milestoneDeadlines
        });

        vm.prank(creator);
        (campaignId, campaignAddr) = factory.createCampaign(config);
    }

    /// @dev Creates an ERC-20 campaign (paymentToken = mockToken)
    function _createERC20Campaign() internal returns (uint256 campaignId, address campaignAddr) {
        uint256[] memory milestoneAmounts = new uint256[](2);
        milestoneAmounts[0] = 6_000 ether;
        milestoneAmounts[1] = 4_000 ether;

        string[] memory milestoneDescriptions = new string[](2);
        milestoneDescriptions[0] = "Phase 1";
        milestoneDescriptions[1] = "Phase 2";

        uint64[] memory milestoneDeadlines = new uint64[](2);
        milestoneDeadlines[0] = uint64(block.timestamp + 15 days);
        milestoneDeadlines[1] = uint64(block.timestamp + 30 days);

        CampaignLib.CampaignConfig memory config = CampaignLib.CampaignConfig({
            creator: creator,
            paymentToken: address(mockToken),
            goalAmount: 10_000 ether,
            deadline: uint64(block.timestamp + DURATION),
            metadataURI: "ipfs://QmTestERC20Campaign",
            milestoneAmounts: milestoneAmounts,
            milestoneDescriptions: milestoneDescriptions,
            milestoneDeadlines: milestoneDeadlines
        });

        vm.prank(creator);
        (campaignId, campaignAddr) = factory.createCampaign(config);
    }

    function _createAndApproveCampaign() internal returns (uint256 campaignId, Campaign campaign) {
        address campaignAddr;
        (campaignId, campaignAddr) = _createDefaultCampaign();
        campaign = Campaign(payable(campaignAddr));

        vm.prank(owner);
        factory.approveCampaign(campaignId);
    }

    function _createAndApproveERC20Campaign() internal returns (uint256 campaignId, Campaign campaign) {
        address campaignAddr;
        (campaignId, campaignAddr) = _createERC20Campaign();
        campaign = Campaign(payable(campaignAddr));

        vm.prank(owner);
        factory.approveCampaign(campaignId);
    }

    /// @dev Fully funds, submits evidence, and approves a single milestone
    function _approveMilestone(uint256 campId, Campaign campaign, uint256 msId) internal {
        vm.prank(creator);
        campaign.submitMilestoneEvidence(keccak256(abi.encodePacked("evidence_", msId)));

        vm.prank(owner);
        factory.approveMilestone(campId, msId);
    }

    // ==================== Factory Tests ====================

    function test_CreateCampaign() public {
        (uint256 id, address addr) = _createDefaultCampaign();
        assertEq(id, 0);
        assertTrue(addr != address(0));
        assertEq(factory.campaignCount(), 1);
    }

    function test_ApproveCampaign() public {
        (, Campaign campaign) = _createAndApproveCampaign();
        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.Active));
    }

    function test_OnlyOperatorCanApprove() public {
        (uint256 id,) = _createDefaultCampaign();

        vm.prank(donor1);
        vm.expectRevert(CampaignFactory.NotOperator.selector);
        factory.approveCampaign(id);
    }

    function test_GetCreatorCampaigns() public {
        _createDefaultCampaign();
        _createDefaultCampaign();

        uint256[] memory ids = factory.getCreatorCampaigns(creator);
        assertEq(ids.length, 2);
    }

    function test_SetTreasury() public {
        address newTreasury = makeAddr("newTreasury");
        vm.prank(owner);
        factory.setTreasury(newTreasury);
        assertEq(factory.treasury(), newTreasury);
    }

    function test_SetTreasuryRevertsZeroAddress() public {
        vm.prank(owner);
        vm.expectRevert(CampaignFactory.ZeroAddress.selector);
        factory.setTreasury(address(0));
    }

    function test_SetOperator() public {
        address op = makeAddr("operator");
        vm.prank(owner);
        factory.setOperator(op, true);
        assertTrue(factory.operators(op));

        vm.prank(owner);
        factory.setOperator(op, false);
        assertFalse(factory.operators(op));
    }

    function test_SetDonationReceipt() public {
        address receipt = makeAddr("receipt");
        vm.prank(owner);
        factory.setDonationReceipt(receipt);
        assertEq(factory.donationReceipt(), receipt);
    }

    function test_PauseFactory() public {
        vm.prank(owner);
        factory.pause();

        // Creating a campaign should fail when factory is paused
        uint256[] memory ma = new uint256[](1);
        ma[0] = 10_000 ether;
        string[] memory md = new string[](1);
        md[0] = "Phase 1";
        uint64[] memory mdd = new uint64[](1);
        mdd[0] = uint64(block.timestamp + 30 days);

        CampaignLib.CampaignConfig memory config = CampaignLib.CampaignConfig({
            creator: creator,
            paymentToken: address(0),
            goalAmount: 10_000 ether,
            deadline: uint64(block.timestamp + DURATION),
            metadataURI: "ipfs://test",
            milestoneAmounts: ma,
            milestoneDescriptions: md,
            milestoneDeadlines: mdd
        });

        vm.prank(creator);
        vm.expectRevert();
        factory.createCampaign(config);
    }

    function test_UnpauseFactory() public {
        vm.prank(owner);
        factory.pause();
        vm.prank(owner);
        factory.unpause();

        // Creating should work again
        (uint256 id, ) = _createDefaultCampaign();
        assertEq(id, 0);
    }

    function test_InvalidCampaignId() public {
        vm.prank(owner);
        vm.expectRevert();
        factory.approveCampaign(999);
    }

    // ==================== ETH Donation Tests ====================

    function test_DonateETH() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        uint256 amount = 1000 ether;
        vm.prank(donor1);
        campaign.donate{value: amount}(0);

        assertEq(campaign.totalRaised(), amount);
        assertEq(campaign.donations(donor1), amount);
        assertEq(campaign.getDonorCount(), 1);
    }

    function test_MultipleDonors() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: 5000 ether}(0);

        vm.prank(donor2);
        campaign.donate{value: 3000 ether}(0);

        assertEq(campaign.totalRaised(), 8000 ether);
        assertEq(campaign.getDonorCount(), 2);
    }

    function test_MultipleDonationsFromSameDonor() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: 1000 ether}(0);
        vm.prank(donor1);
        campaign.donate{value: 2000 ether}(0);

        // Donor count should still be 1 (dedup)
        assertEq(campaign.getDonorCount(), 1);
        // But total donation tracked correctly
        assertEq(campaign.donations(donor1), 3000 ether);
    }

    function test_DonateExactGoal() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        assertEq(campaign.totalRaised(), GOAL);
        assertEq(campaign.remainingAmount(), 0);
        assertEq(campaign.progressBps(), 10_000); // 100%
    }

    function test_CannotDonateOverGoal() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        vm.expectRevert();
        campaign.donate{value: GOAL + 1 ether}(0);
    }

    function test_CannotDonateZeroETH() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        vm.expectRevert(Campaign.ZeroAmount.selector);
        campaign.donate{value: 0}(0);
    }

    function test_CannotDonateWhenNotActive() public {
        (uint256 id, address addr) = _createDefaultCampaign();
        Campaign campaign = Campaign(payable(addr));

        vm.prank(donor1);
        vm.expectRevert();
        campaign.donate{value: 100 ether}(0);
    }

    function test_CannotDonateAfterDeadline() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        // Warp past deadline
        vm.warp(block.timestamp + DURATION + 1);

        vm.prank(donor1);
        vm.expectRevert(Campaign.CampaignExpired.selector);
        campaign.donate{value: 100 ether}(0);
    }

    // ==================== ERC-20 Donation Tests ====================

    function test_DonateERC20() public {
        (, Campaign campaign) = _createAndApproveERC20Campaign();

        uint256 amount = 5000 ether;
        vm.prank(donor1);
        mockToken.approve(address(campaign), amount);

        vm.prank(donor1);
        campaign.donate(amount);

        assertEq(campaign.totalRaised(), amount);
        assertEq(campaign.donations(donor1), amount);
        assertEq(mockToken.balanceOf(address(campaign)), amount);
    }

    function test_CannotDonateZeroERC20() public {
        (, Campaign campaign) = _createAndApproveERC20Campaign();

        vm.prank(donor1);
        vm.expectRevert(Campaign.ZeroAmount.selector);
        campaign.donate(0);
    }

    function test_ERC20DonationOverGoalReverts() public {
        (, Campaign campaign) = _createAndApproveERC20Campaign();

        uint256 overGoal = 10_001 ether;
        vm.prank(donor1);
        mockToken.approve(address(campaign), overGoal);

        vm.prank(donor1);
        vm.expectRevert();
        campaign.donate(overGoal);
    }

    // ==================== Milestone Tests ====================

    function test_SubmitMilestoneEvidence() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        // Donate enough for first milestone
        vm.prank(donor1);
        campaign.donate{value: 5000 ether}(0);

        bytes32 evidence = keccak256("medical_receipts");
        vm.prank(creator);
        campaign.submitMilestoneEvidence(evidence);

        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.MilestoneReview));
    }

    function test_OnlyCreatorCanSubmitEvidence() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: 5000 ether}(0);

        vm.prank(donor1);
        vm.expectRevert(Campaign.OnlyCreator.selector);
        campaign.submitMilestoneEvidence(keccak256("hacker_evidence"));
    }

    function test_ApproveMilestoneReleasesFunds() public {
        (, Campaign campaign) = _createAndApproveCampaign();
        uint256 id = 0; // Get campaign ID from factory

        // Fully fund the campaign
        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        // Submit evidence for milestone 0
        bytes32 evidence = keccak256("evidence1");
        vm.prank(creator);
        campaign.submitMilestoneEvidence(evidence);

        // Record creator balance before
        uint256 creatorBalBefore = creator.balance;

        // Approve milestone
        vm.prank(owner);
        factory.approveMilestone(id, 0);

        // Check funds released (5000 ETH minus 0.5% fee = 4975 ETH)
        uint256 expectedFee = (5000 ether * 50) / 10_000; // 25 ETH
        uint256 expectedNet = 5000 ether - expectedFee;

        assertEq(creator.balance - creatorBalBefore, expectedNet);
        assertEq(campaign.totalReleased(), 5000 ether);
    }

    function test_RejectMilestoneAllowsResubmit() public {
        (, Campaign campaign) = _createAndApproveCampaign();
        uint256 id = 0;

        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        // Submit and reject
        vm.prank(creator);
        campaign.submitMilestoneEvidence(keccak256("bad_evidence"));

        vm.prank(owner);
        factory.rejectMilestone(id, 0);

        // Campaign should be back to Active
        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.Active));

        // Creator can resubmit
        vm.prank(creator);
        campaign.submitMilestoneEvidence(keccak256("good_evidence"));
        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.MilestoneReview));
    }

    function test_CompleteCampaignLifecycle() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        // Fully fund the campaign
        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        // --- Milestone 0: 5,000 ETH ---
        _approveMilestone(id, campaign, 0);
        assertEq(campaign.currentMilestone(), 1);
        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.Active));

        // --- Milestone 1: 20,000 ETH ---
        _approveMilestone(id, campaign, 1);
        assertEq(campaign.currentMilestone(), 2);
        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.Active));

        // --- Milestone 2: 5,000 ETH (final) ---
        _approveMilestone(id, campaign, 2);
        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.Completed));
        assertEq(campaign.totalReleased(), GOAL);
    }

    function test_InvalidMilestoneIdReverts() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        vm.prank(creator);
        campaign.submitMilestoneEvidence(keccak256("evidence"));

        // Milestone 99 doesn't exist
        vm.prank(owner);
        vm.expectRevert();
        factory.approveMilestone(id, 99);
    }

    // ==================== Cancellation & Refund Tests ====================

    function test_CancelCampaign() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(owner);
        factory.cancelCampaign(id);

        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.Cancelled));
    }

    function test_CannotCancelCompletedCampaign() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        // Complete the campaign
        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);
        _approveMilestone(id, campaign, 0);
        _approveMilestone(id, campaign, 1);
        _approveMilestone(id, campaign, 2);
        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.Completed));

        // Try to cancel — should revert
        vm.prank(owner);
        vm.expectRevert();
        factory.cancelCampaign(id);
    }

    function test_RefundOnCancel() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        uint256 donateAmount = 1000 ether;
        vm.prank(donor1);
        campaign.donate{value: donateAmount}(0);

        // Cancel
        vm.prank(owner);
        factory.cancelCampaign(id);

        // Claim refund
        uint256 balBefore = donor1.balance;
        vm.prank(donor1);
        campaign.claimRefund();

        assertEq(donor1.balance - balBefore, donateAmount);
        assertTrue(campaign.refundClaimed(donor1));
    }

    function test_PartialRefundAfterMilestoneRelease() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        // Donor fully funds the campaign
        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        // Approve milestone 0 (releases 5,000 ETH)
        _approveMilestone(id, campaign, 0);
        assertEq(campaign.totalReleased(), 5_000 ether);

        // Then cancel the campaign (25,000 ETH unreleased)
        vm.prank(owner);
        factory.cancelCampaign(id);

        // Refund should be proportional: donor donated 30,000, unreleased = 25,000
        // refund = 30,000 * (25,000 / 30,000) = ~25,000 (may have integer division dust)
        uint256 balBefore = donor1.balance;
        vm.prank(donor1);
        campaign.claimRefund();

        uint256 expectedRefund = 25_000 ether;
        // Allow 1 wei rounding dust from integer division
        assertApproxEqAbs(donor1.balance - balBefore, expectedRefund, 1e4);
    }

    function test_RefundOnExpiry() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        uint256 donateAmount = 1000 ether;
        vm.prank(donor1);
        campaign.donate{value: donateAmount}(0);

        // Warp past deadline and mark expired
        vm.warp(block.timestamp + DURATION + 1);
        campaign.markExpired();

        // Claim refund after expiry
        uint256 balBefore = donor1.balance;
        vm.prank(donor1);
        campaign.claimRefund();
        assertEq(donor1.balance - balBefore, donateAmount);
    }

    function test_CannotRefundTwice() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: 1000 ether}(0);

        vm.prank(owner);
        factory.cancelCampaign(id);

        vm.prank(donor1);
        campaign.claimRefund();

        vm.prank(donor1);
        vm.expectRevert(Campaign.RefundAlreadyClaimed.selector);
        campaign.claimRefund();
    }

    function test_CannotRefundWithZeroDonation() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: 1000 ether}(0);

        vm.prank(owner);
        factory.cancelCampaign(id);

        // donor2 never donated — should revert
        vm.prank(donor2);
        vm.expectRevert(Campaign.NoRefundAvailable.selector);
        campaign.claimRefund();
    }

    function test_CannotRefundWhenActive() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: 1000 ether}(0);

        // Campaign is still active — refund should fail
        vm.prank(donor1);
        vm.expectRevert(Campaign.CampaignNotExpiredOrCancelled.selector);
        campaign.claimRefund();
    }

    // ==================== Expiry Tests ====================

    function test_MarkExpired() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        // Warp past deadline
        vm.warp(block.timestamp + DURATION + 1);

        campaign.markExpired();
        assertEq(uint256(campaign.status()), uint256(CampaignLib.CampaignStatus.Expired));
    }

    function test_CannotMarkExpiredBeforeDeadline() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.expectRevert(Campaign.CampaignNotExpiredOrCancelled.selector);
        campaign.markExpired();
    }

    // ==================== View Functions ====================

    function test_RemainingAmount() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: 10_000 ether}(0);

        assertEq(campaign.remainingAmount(), 20_000 ether);
    }

    function test_RemainingAmountFullyFunded() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        assertEq(campaign.remainingAmount(), 0);
    }

    function test_ProgressBps() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        campaign.donate{value: 15_000 ether}(0);

        assertEq(campaign.progressBps(), 5000); // 50%
    }

    function test_GetMilestoneCount() public {
        (, Campaign campaign) = _createAndApproveCampaign();
        assertEq(campaign.getMilestoneCount(), 3);
    }

    function test_GetAllMilestones() public {
        (, Campaign campaign) = _createAndApproveCampaign();
        CampaignLib.Milestone[] memory ms = campaign.getAllMilestones();
        assertEq(ms.length, 3);
        assertEq(ms[0].targetAmount, 5_000 ether);
        assertEq(ms[1].targetAmount, 20_000 ether);
        assertEq(ms[2].targetAmount, 5_000 ether);
    }

    // ==================== Metadata Tests ====================

    function test_UpdateMetadataByCreator() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(creator);
        campaign.updateMetadata("ipfs://QmNewMetadata");
        assertEq(campaign.metadataURI(), "ipfs://QmNewMetadata");
    }

    function test_UpdateMetadataByNonCreatorReverts() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(donor1);
        vm.expectRevert(Campaign.OnlyCreator.selector);
        campaign.updateMetadata("ipfs://QmHacked");
    }

    // ==================== Fee Rate Tests ====================

    function test_SetFeeRate() public {
        vm.prank(owner);
        factory.setFeeRate(100); // 1%
        assertEq(factory.feeRate(), 100);
    }

    function test_CannotExceedMaxFeeRate() public {
        vm.prank(owner);
        vm.expectRevert();
        factory.setFeeRate(300); // 3% > 2% max
    }

    function test_SetFeeRateToZero() public {
        vm.prank(owner);
        factory.setFeeRate(0);
        assertEq(factory.feeRate(), 0);
    }

    // ==================== Pause Tests ====================

    function test_PauseCampaign() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(owner);
        factory.pauseCampaign(id);

        vm.prank(donor1);
        vm.expectRevert();
        campaign.donate{value: 100 ether}(0);
    }

    function test_UnpauseCampaignAllowsDonation() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(owner);
        factory.pauseCampaign(id);

        vm.prank(owner);
        factory.unpauseCampaign(id);

        // Should work again after unpause
        vm.prank(donor1);
        campaign.donate{value: 100 ether}(0);
        assertEq(campaign.totalRaised(), 100 ether);
    }

    // ==================== Event Emission Tests ====================

    function test_EmitDonationReceived() public {
        (, Campaign campaign) = _createAndApproveCampaign();
        uint256 amount = 500 ether;

        vm.prank(donor1);
        vm.expectEmit(true, true, false, true);
        emit Campaign.DonationReceived(donor1, address(0), amount, amount);
        campaign.donate{value: amount}(0);
    }

    function test_EmitCampaignStatusChanged_OnApprove() public {
        (uint256 id, address addr) = _createDefaultCampaign();
        Campaign campaign = Campaign(payable(addr));

        vm.prank(owner);
        vm.expectEmit(true, true, false, false);
        emit Campaign.CampaignStatusChanged(
            CampaignLib.CampaignStatus.PendingReview,
            CampaignLib.CampaignStatus.Active
        );
        factory.approveCampaign(id);
    }

    function test_EmitCampaignStatusChanged_OnCancel() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(owner);
        vm.expectEmit(true, true, false, false);
        emit Campaign.CampaignStatusChanged(
            CampaignLib.CampaignStatus.Active,
            CampaignLib.CampaignStatus.Cancelled
        );
        factory.cancelCampaign(id);
    }

    function test_EmitMilestoneEvidenceSubmitted() public {
        (, Campaign campaign) = _createAndApproveCampaign();
        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        bytes32 evidence = keccak256("evidence_doc");
        vm.prank(creator);
        vm.expectEmit(true, false, false, true);
        emit Campaign.MilestoneEvidenceSubmitted(0, evidence);
        campaign.submitMilestoneEvidence(evidence);
    }

    function test_EmitMilestoneApproved() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();
        vm.prank(donor1);
        campaign.donate{value: GOAL}(0);

        vm.prank(creator);
        campaign.submitMilestoneEvidence(keccak256("ev"));

        vm.prank(owner);
        vm.expectEmit(true, false, false, true);
        emit Campaign.MilestoneApproved(0, 5_000 ether);
        factory.approveMilestone(id, 0);
    }

    function test_EmitRefundClaimed() public {
        (uint256 id, Campaign campaign) = _createAndApproveCampaign();
        uint256 amount = 2000 ether;
        vm.prank(donor1);
        campaign.donate{value: amount}(0);

        vm.prank(owner);
        factory.cancelCampaign(id);

        vm.prank(donor1);
        vm.expectEmit(true, false, false, true);
        emit Campaign.RefundClaimed(donor1, amount);
        campaign.claimRefund();
    }

    function test_EmitMetadataUpdated() public {
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.prank(creator);
        vm.expectEmit(false, false, false, true);
        emit Campaign.MetadataUpdated("ipfs://QmNewURI");
        campaign.updateMetadata("ipfs://QmNewURI");
    }

    // ==================== Fuzz Tests ====================

    function testFuzz_DonateETHWithinGoal(uint256 amount) public {
        amount = bound(amount, 1, GOAL);
        (, Campaign campaign) = _createAndApproveCampaign();

        vm.deal(donor1, amount);
        vm.prank(donor1);
        campaign.donate{value: amount}(0);

        assertEq(campaign.totalRaised(), amount);
        assertEq(campaign.donations(donor1), amount);
    }

    function testFuzz_ProgressBps(uint256 donated) public {
        donated = bound(donated, 0, GOAL);
        (, Campaign campaign) = _createAndApproveCampaign();

        if (donated > 0) {
            vm.deal(donor1, donated);
            vm.prank(donor1);
            campaign.donate{value: donated}(0);
        }

        uint256 expected = GOAL > 0 ? (donated * 10_000) / GOAL : 0;
        assertEq(campaign.progressBps(), expected);
    }
}
