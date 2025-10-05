// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {HopePaymaster} from "../../src/account/HopePaymaster.sol";

/**
 * @title HopePaymasterTest
 * @notice Tests for HopePaymaster admin functions, limits, and pausability.
 * @dev  Note: Full IPaymaster integration (validatePaymasterUserOp) requires an EntryPoint mock,
 *       which is complex. These tests cover the admin and configuration surface.
 */
contract HopePaymasterTest is Test {
    HopePaymaster public paymaster;

    address public admin;
    address public verifier;
    address public user;
    address public entryPoint;

    uint256 public constant USER_DAILY_LIMIT = 0.01 ether;
    uint256 public constant GLOBAL_DAILY_LIMIT = 1 ether;

    function setUp() public {
        admin = makeAddr("admin");
        verifier = makeAddr("verifier");
        user = makeAddr("user");
        entryPoint = makeAddr("entryPoint");

        vm.prank(admin);
        paymaster = new HopePaymaster(entryPoint, admin, verifier, USER_DAILY_LIMIT, GLOBAL_DAILY_LIMIT);
    }

    // ==================== Constructor ====================

    function test_InitialState() public view {
        assertEq(paymaster.verifier(), verifier);
        assertEq(paymaster.userDailyLimit(), USER_DAILY_LIMIT);
        assertEq(paymaster.globalDailyLimit(), GLOBAL_DAILY_LIMIT);
        assertEq(paymaster.owner(), admin);
        assertEq(address(paymaster.ENTRY_POINT()), entryPoint);
    }

    function test_RevertOnZeroEntryPoint() public {
        vm.prank(admin);
        vm.expectRevert();
        new HopePaymaster(address(0), admin, verifier, USER_DAILY_LIMIT, GLOBAL_DAILY_LIMIT);
    }

    function test_RevertOnZeroVerifier() public {
        vm.prank(admin);
        vm.expectRevert();
        new HopePaymaster(entryPoint, admin, address(0), USER_DAILY_LIMIT, GLOBAL_DAILY_LIMIT);
    }

    // ==================== Admin: Set Verifier ====================

    function test_SetVerifier() public {
        address newVerifier = makeAddr("newVerifier");

        vm.prank(admin);
        paymaster.setVerifier(newVerifier);

        assertEq(paymaster.verifier(), newVerifier);
    }

    function test_SetVerifierRevertsOnZeroAddress() public {
        vm.prank(admin);
        vm.expectRevert();
        paymaster.setVerifier(address(0));
    }

    function test_OnlyOwnerCanSetVerifier() public {
        vm.prank(user);
        vm.expectRevert();
        paymaster.setVerifier(makeAddr("hacker"));
    }

    // ==================== Admin: Set Limits ====================

    function test_SetLimits() public {
        uint256 newUserLimit = 0.02 ether;
        uint256 newGlobalLimit = 2 ether;

        vm.prank(admin);
        paymaster.setLimits(newUserLimit, newGlobalLimit);

        assertEq(paymaster.userDailyLimit(), newUserLimit);
        assertEq(paymaster.globalDailyLimit(), newGlobalLimit);
    }

    function test_OnlyOwnerCanSetLimits() public {
        vm.prank(user);
        vm.expectRevert();
        paymaster.setLimits(0.1 ether, 10 ether);
    }

    // ==================== Pause / Unpause ====================

    function test_PauseAndUnpause() public {
        vm.startPrank(admin);

        paymaster.pause();
        assertTrue(paymaster.paused());

        paymaster.unpause();
        assertFalse(paymaster.paused());

        vm.stopPrank();
    }

    function test_OnlyOwnerCanPause() public {
        vm.prank(user);
        vm.expectRevert();
        paymaster.pause();
    }

    function test_OnlyOwnerCanUnpause() public {
        vm.prank(admin);
        paymaster.pause();

        vm.prank(user);
        vm.expectRevert();
        paymaster.unpause();
    }

    // ==================== Receive ETH ====================

    function test_CanReceiveETH() public {
        vm.deal(user, 1 ether);
        vm.prank(user);
        (bool success, ) = address(paymaster).call{value: 0.5 ether}("");
        assertTrue(success);
        assertEq(address(paymaster).balance, 0.5 ether);
    }

    // ==================== Events ====================

    function test_VerifierUpdatedEvent() public {
        address newVerifier = makeAddr("newVerifier");

        vm.prank(admin);
        vm.expectEmit(true, true, false, false);
        emit HopePaymaster.VerifierUpdated(verifier, newVerifier);
        paymaster.setVerifier(newVerifier);
    }

    function test_LimitsUpdatedEvent() public {
        vm.prank(admin);
        vm.expectEmit(false, false, false, true);
        emit HopePaymaster.LimitsUpdated(0.05 ether, 5 ether);
        paymaster.setLimits(0.05 ether, 5 ether);
    }

    // ==================== Additional Coverage ====================

    function test_ReceiveETHMultiple() public {
        address user2 = makeAddr("user2");        vm.deal(user2, 5 ether);

        vm.prank(user2);
        (bool s1,) = address(paymaster).call{value: 1 ether}("");
        assertTrue(s1);

        vm.prank(user2);
        (bool s2,) = address(paymaster).call{value: 2 ether}("");
        assertTrue(s2);

        assertEq(address(paymaster).balance, 3 ether);
    }

    function test_NonOwnerCannotSetVerifier() public {
        address random = makeAddr("random");
        vm.prank(random);
        vm.expectRevert();
        paymaster.setVerifier(random);
    }

    function test_NonOwnerCannotSetLimits() public {
        address random = makeAddr("random");
        vm.prank(random);
        vm.expectRevert();
        paymaster.setLimits(1 ether, 10 ether);
    }

    function test_CannotSetVerifierToZeroAddress() public {
        vm.prank(admin);
        vm.expectRevert();
        paymaster.setVerifier(address(0));
    }

    function test_InitialConfiguration() public view {
        assertEq(paymaster.verifier(), verifier);
        assertGt(paymaster.userDailyLimit(), 0);
        assertGt(paymaster.globalDailyLimit(), 0);
    }
}

