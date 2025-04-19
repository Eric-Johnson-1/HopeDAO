// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {VerificationLib} from "../../src/libraries/VerificationLib.sol";

/**
 * @title VerificationLibHarness
 * @notice Wrapper that exposes internal library functions for testing.
 */
contract VerificationLibHarness {
    function updateReputation(uint256 currentReputation, bool wasCorrect) external pure returns (uint256) {
        return VerificationLib.updateReputation(currentReputation, wasCorrect);
    }

    function checkQuorum(
        uint256 approvals,
        uint256 rejections,
        uint256 requiredVerifiers
    ) external pure returns (bool reached, bool approved) {
        return VerificationLib.checkQuorum(approvals, rejections, requiredVerifiers);
    }

    function MAX_REPUTATION() external pure returns (uint256) {
        return VerificationLib.MAX_REPUTATION;
    }

    function CORRECT_VERIFICATION_POINTS() external pure returns (uint256) {
        return VerificationLib.CORRECT_VERIFICATION_POINTS;
    }

    function INCORRECT_VERIFICATION_PENALTY() external pure returns (uint256) {
        return VerificationLib.INCORRECT_VERIFICATION_PENALTY;
    }

    function MIN_ACTIVE_REPUTATION() external pure returns (uint256) {
        return VerificationLib.MIN_ACTIVE_REPUTATION;
    }
}

/**
 * @title VerificationLibTest
 * @notice Unit and fuzz tests for the VerificationLib library.
 *         Tests reputation scoring, caps, floors, and quorum logic.
 */
contract VerificationLibTest is Test {
    VerificationLibHarness public lib;

    function setUp() public {
        lib = new VerificationLibHarness();
    }

    // ==================== Constants ====================

    function test_Constants() public view {
        assertEq(lib.MAX_REPUTATION(), 10_000);
        assertEq(lib.CORRECT_VERIFICATION_POINTS(), 100);
        assertEq(lib.INCORRECT_VERIFICATION_PENALTY(), 500);
        assertEq(lib.MIN_ACTIVE_REPUTATION(), 1_000);
    }

    // ==================== updateReputation() — correct ====================

    function test_UpdateReputation_CorrectIncreasesBy100() public view {
        uint256 newRep = lib.updateReputation(5_000, true);
        assertEq(newRep, 5_100);
    }

    function test_UpdateReputation_CorrectFromZero() public view {
        uint256 newRep = lib.updateReputation(0, true);
        assertEq(newRep, 100);
    }

    function test_UpdateReputation_CorrectCapsAtMax() public view {
        // 9,950 + 100 = 10,050 -> capped at 10,000
        uint256 newRep = lib.updateReputation(9_950, true);
        assertEq(newRep, 10_000);
    }

    function test_UpdateReputation_CorrectAtMax() public view {
        // Already at max, stays at max
        uint256 newRep = lib.updateReputation(10_000, true);
        assertEq(newRep, 10_000);
    }

    function test_UpdateReputation_CorrectJustBelowCap() public view {
        // 9,900 + 100 = 10,000 (exactly max)
        uint256 newRep = lib.updateReputation(9_900, true);
        assertEq(newRep, 10_000);
    }

    // ==================== updateReputation() — incorrect ====================

    function test_UpdateReputation_IncorrectDecreasesBy500() public view {
        uint256 newRep = lib.updateReputation(5_000, false);
        assertEq(newRep, 4_500);
    }

    function test_UpdateReputation_IncorrectFloorsAtZero() public view {
        // 300 - 500 -> floored at 0
        uint256 newRep = lib.updateReputation(300, false);
        assertEq(newRep, 0);
    }

    function test_UpdateReputation_IncorrectFromZero() public view {
        uint256 newRep = lib.updateReputation(0, false);
        assertEq(newRep, 0);
    }

    function test_UpdateReputation_IncorrectExactPenalty() public view {
        // 500 - 500 = 0 (edge: currentReputation == penalty)
        uint256 newRep = lib.updateReputation(500, false);
        assertEq(newRep, 0);
    }

    function test_UpdateReputation_IncorrectJustAbovePenalty() public view {
        // 501 - 500 = 1
        uint256 newRep = lib.updateReputation(501, false);
        assertEq(newRep, 1);
    }

    // ==================== updateReputation() — fuzz ====================

    function testFuzz_UpdateReputation_CorrectNeverExceedsMax(uint256 rep) public view {
        rep = bound(rep, 0, 100_000); // Allow values above max to test capping
        uint256 newRep = lib.updateReputation(rep, true);
        assertLe(newRep, lib.MAX_REPUTATION());
    }

    function testFuzz_UpdateReputation_IncorrectNeverUnderflows(uint256 rep) public view {
        rep = bound(rep, 0, 100_000);
        uint256 newRep = lib.updateReputation(rep, false);
        // Result should be a valid uint256 (no revert) and <= original
        assertLe(newRep, rep);
    }

    // ==================== checkQuorum() ====================

    function test_CheckQuorum_Reached_Approved() public view {
        // 2 approvals, 1 rejection, required = 3 → reached, approved (2/3 = 66.7% >= 66.7%)
        (bool reached, bool approved) = lib.checkQuorum(2, 1, 3);
        assertTrue(reached);
        assertTrue(approved);
    }

    function test_CheckQuorum_Reached_Rejected() public view {
        // 1 approval, 2 rejections, required = 3 → reached, NOT approved (1/3 < 2/3)
        (bool reached, bool approved) = lib.checkQuorum(1, 2, 3);
        assertTrue(reached);
        assertFalse(approved);
    }

    function test_CheckQuorum_NotReached() public view {
        // 1 approval, 0 rejections, required = 3 → NOT reached
        (bool reached, bool approved) = lib.checkQuorum(1, 0, 3);
        assertFalse(reached);
        assertFalse(approved);
    }

    function test_CheckQuorum_ExactThreshold() public view {
        // 2 approvals, 1 rejection → approvals * 3 = 6 >= total * 2 = 6 → approved
        (bool reached, bool approved) = lib.checkQuorum(2, 1, 3);
        assertTrue(reached);
        assertTrue(approved);
    }

    function test_CheckQuorum_JustBelowThreshold() public view {
        // 3 approvals, 3 rejections → 3*3=9 < 6*2=12 → NOT approved
        (bool reached, bool approved) = lib.checkQuorum(3, 3, 6);
        assertTrue(reached);
        assertFalse(approved);
    }

    function test_CheckQuorum_Unanimous() public view {
        // All approve
        (bool reached, bool approved) = lib.checkQuorum(3, 0, 3);
        assertTrue(reached);
        assertTrue(approved);
    }

    function test_CheckQuorum_AllReject() public view {
        // All reject
        (bool reached, bool approved) = lib.checkQuorum(0, 3, 3);
        assertTrue(reached);
        assertFalse(approved);
    }

    function test_CheckQuorum_MoreThanRequired() public view {
        // Exceeds required: 5 approvals, 1 rejection, required 3
        (bool reached, bool approved) = lib.checkQuorum(5, 1, 3);
        assertTrue(reached);
        assertTrue(approved);
    }

    function test_CheckQuorum_ZeroRequired() public view {
        // 0 required verifiers — edge case
        (bool reached, bool approved) = lib.checkQuorum(0, 0, 0);
        assertTrue(reached);
        // 0 * 3 >= 0 * 2 → true
        assertTrue(approved);
    }
}
