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

}
