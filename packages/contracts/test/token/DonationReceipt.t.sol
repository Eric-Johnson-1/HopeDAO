// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {DonationReceipt} from "../../src/token/DonationReceipt.sol";

/**
 * @title DonationReceiptTest
 * @notice Unit tests for the DonationReceipt soulbound NFT contract.
 */
contract DonationReceiptTest is Test {
    DonationReceipt public receipt;
    address public admin;
    address public minter;
    address public donor;
    address public donor2;

    function setUp() public {
        admin = makeAddr("admin");
        minter = makeAddr("minter");
        donor = makeAddr("donor");
        donor2 = makeAddr("donor2");

        vm.startPrank(admin);
        receipt = new DonationReceipt(admin, "ipfs://test/");
        receipt.grantRole(receipt.MINTER_ROLE(), minter);
        vm.stopPrank();
    }

    // ==================== Deployment ====================

    function test_InitialState() public view {
        assertTrue(receipt.hasRole(receipt.DEFAULT_ADMIN_ROLE(), admin));
        assertTrue(receipt.hasRole(receipt.MINTER_ROLE(), minter));
        assertEq(receipt.totalDonors(), 0);
    }

    // ==================== Record Donation ====================

    function test_RecordDonation_FirstDonor() public {
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 50e6); // 50 USDC

        assertEq(receipt.donorTotalDonated(donor), 50e6);
        assertEq(receipt.donorCampaignTotal(donor, 1), 50e6);
        assertEq(receipt.totalDonors(), 1);
    }

    function test_RecordDonation_TierUpgrade() public {
        // Tier 1 threshold: 1 USDC
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 1e6);

        assertEq(receipt.balanceOf(donor, 1), 1); // Tier 1 minted
        assertEq(receipt.getDonorTier(donor), 1);
    }

    function test_RecordDonation_MultipleTiers() public {
        // First donate 100 USDC (crosses Tier 1 and Tier 2)
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 100e6);

        assertEq(receipt.balanceOf(donor, 1), 1); // Tier 1
        assertEq(receipt.balanceOf(donor, 2), 1); // Tier 2
        assertEq(receipt.getDonorTier(donor), 2);
    }

    function test_RecordDonation_ProgressiveTierUp() public {
        // First: 50 USDC (Tier 1)
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 50e6);
        assertEq(receipt.getDonorTier(donor), 1);

        // Second: 60 USDC (now 110 total, Tier 2)
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 60e6);
        assertEq(receipt.getDonorTier(donor), 2);
        assertEq(receipt.balanceOf(donor, 2), 1);
    }

    // ==================== Soulbound ====================

    function test_CannotTransfer() public {
        // Mint a tier
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 1e6);

        // Try to transfer
        vm.prank(donor);
        vm.expectRevert(DonationReceipt.SoulboundTransferBlocked.selector);
        receipt.safeTransferFrom(donor, donor2, 1, 1, "");
    }

    function test_CannotBatchTransfer() public {
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 1e6);

        uint256[] memory ids = new uint256[](1);
        ids[0] = 1;
        uint256[] memory amounts = new uint256[](1);
        amounts[0] = 1;

        vm.prank(donor);
        vm.expectRevert(DonationReceipt.SoulboundTransferBlocked.selector);
        receipt.safeBatchTransferFrom(donor, donor2, ids, amounts, "");
    }

    // ==================== URI ====================

    function test_Uri() public view {
        assertEq(receipt.uri(1), "ipfs://test/1.json");
        assertEq(receipt.uri(5), "ipfs://test/5.json");
    }

    function test_SetBaseURI() public {
        vm.prank(admin);
        receipt.setBaseURI("ipfs://newbase/");
        assertEq(receipt.uri(1), "ipfs://newbase/1.json");
    }

    // ==================== Access Control ====================

    function test_OnlyMinterCanRecord() public {
        vm.prank(donor);
        vm.expectRevert();
        receipt.recordDonation(donor, 1, 1e6);
    }

    // ==================== Errors ====================

    function test_RevertOnZeroAddress() public {
        vm.prank(minter);
        vm.expectRevert(DonationReceipt.ZeroAddress.selector);
        receipt.recordDonation(address(0), 1, 1e6);
    }

    function test_RevertOnZeroAmount() public {
        vm.prank(minter);
        vm.expectRevert(DonationReceipt.ZeroAmount.selector);
        receipt.recordDonation(donor, 1, 0);
    }

    function test_ConstructorRevertOnZeroAdmin() public {
        vm.expectRevert(DonationReceipt.ZeroAddress.selector);
        new DonationReceipt(address(0), "ipfs://test/");
    }

    // ==================== Additional Coverage ====================

    function test_AllFiveTiers() public {
        // Tier thresholds: 100, 500, 1000, 5000, 10000
        uint256[5] memory amounts = [uint256(100e18), 500e18, 1000e18, 5000e18, 10_000e18];

        uint256 cumulative = 0;
        for (uint256 i = 0; i < 5; i++) {
            cumulative += amounts[i];
            vm.prank(minter);
            receipt.recordDonation(donor, 1, amounts[i]);
        }

        // Donor should have tier 5 NFT (highest tier)
        assertGt(receipt.balanceOf(donor, 5), 0);
    }

    function test_MultiCampaignDonation() public {
        // Donate to campaign 1
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 200e18);

        // Donate to campaign 2
        vm.prank(minter);
        receipt.recordDonation(donor, 2, 300e18);

        // Total across campaigns
        assertEq(receipt.donorTotalDonated(donor), 500e18);
    }

    function test_NoDuplicateTierMint() public {
        // Two donations in same tier range — should only mint once
        vm.prank(minter);
        receipt.recordDonation(donor, 1, 150e18);

        vm.prank(minter);
        receipt.recordDonation(donor, 1, 100e18);

        // Should still be tier 1 with balance of 1 (not 2)
        assertEq(receipt.balanceOf(donor, 1), 1);
    }

    function test_OnlyAdminCanSetBaseURI() public {
        vm.prank(donor);
        vm.expectRevert();
        receipt.setBaseURI("ipfs://hacked/");
    }

    function test_SupportsERC1155Interface() public view {
        // ERC1155 interface ID = 0xd9b67a26
        assertTrue(receipt.supportsInterface(0xd9b67a26));
    }
}

