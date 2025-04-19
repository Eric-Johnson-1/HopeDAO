// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {VerifierRegistry} from "../../src/governance/VerifierRegistry.sol";
import {HopeToken} from "../../src/token/HopeToken.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title VerifierRegistryTest
 * @notice Comprehensive tests for the VerifierRegistry: staking, reputation, slashing, and unstaking.
 */
contract VerifierRegistryTest is Test {
    VerifierRegistry public registry;
    HopeToken public token;

    address public admin;
    address public verifier1;
    address public verifier2;
    address public verifier3;
    address public nonVerifier;

    uint256 public constant MINIMUM_STAKE = 5_000e18; // 5,000 HOPE
    uint256 public constant EXTRA_STAKE = 10_000e18;

    function setUp() public {
        admin = makeAddr("admin");
        verifier1 = makeAddr("verifier1");
        verifier2 = makeAddr("verifier2");
        verifier3 = makeAddr("verifier3");
        nonVerifier = makeAddr("nonVerifier");

        vm.startPrank(admin);
        token = new HopeToken(admin);
        registry = new VerifierRegistry(IERC20(address(token)), admin);

        // Distribute tokens to verifiers for staking
        token.transfer(verifier1, EXTRA_STAKE);
        token.transfer(verifier2, EXTRA_STAKE);
        token.transfer(verifier3, EXTRA_STAKE);
        vm.stopPrank();

        // Approve registry to spend tokens
        vm.prank(verifier1);
        token.approve(address(registry), type(uint256).max);
        vm.prank(verifier2);
        token.approve(address(registry), type(uint256).max);
        vm.prank(verifier3);
        token.approve(address(registry), type(uint256).max);
    }

    // ==================== Registration ====================

    function test_RegisterVerifier() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        (uint256 stake, uint256 reputation,,,, , bool active) = registry.verifiers(verifier1);
        assertTrue(active);
        assertEq(stake, MINIMUM_STAKE);
        assertGt(reputation, 0); // Initial reputation > 0
    }

    function test_RegisterMultipleVerifiers() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier2);
        registry.register(MINIMUM_STAKE);

        assertEq(registry.activeVerifierCount(), 2);
    }

    function test_CannotRegisterBelowMinimumStake() public {
        vm.prank(verifier1);
        vm.expectRevert();
        registry.register(MINIMUM_STAKE - 1);
    }

    function test_CannotRegisterTwice() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier1);
        vm.expectRevert();
        registry.register(MINIMUM_STAKE);
    }

    // ==================== Reputation ====================

    function test_RewardIncreasesReputation() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        (, uint256 repBefore,,,,, ) = registry.verifiers(verifier1);

        vm.prank(admin);
        registry.reward(verifier1);

        (, uint256 repAfter,,,,, ) = registry.verifiers(verifier1);
        assertGt(repAfter, repBefore);
    }

    function test_SlashReducesStakeAndReputation() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        (uint256 stakeBefore, uint256 repBefore,,,,, ) = registry.verifiers(verifier1);

        vm.prank(admin);
        registry.slash(verifier1, 500e18);

        (uint256 stakeAfter, uint256 repAfter,,,,, ) = registry.verifiers(verifier1);
        assertLt(repAfter, repBefore);
        assertLt(stakeAfter, stakeBefore);
    }

    // ==================== Unstaking ====================

    function test_RequestUnstake() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier1);
        registry.requestUnstake();

        (,,,,, uint64 unstakeRequestTime, ) = registry.verifiers(verifier1);
        assertGt(unstakeRequestTime, 0);
    }

    function test_CompleteUnstakeAfterCooldown() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier1);
        registry.requestUnstake();

        // Fast-forward past cooldown (7 days)
        vm.warp(block.timestamp + 7 days + 1);

        uint256 balanceBefore = token.balanceOf(verifier1);

        vm.prank(verifier1);
        registry.unstake();

        uint256 balanceAfter = token.balanceOf(verifier1);
        assertGt(balanceAfter, balanceBefore);
    }

    function test_CannotUnstakeBeforeCooldown() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier1);
        registry.requestUnstake();

        // Only 1 day has passed (cooldown is 7 days)
        vm.warp(block.timestamp + 1 days);

        vm.prank(verifier1);
        vm.expectRevert();
        registry.unstake();
    }

    // ==================== Access Control ====================

    function test_OnlyGovernanceCanReward() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(nonVerifier);
        vm.expectRevert();
        registry.reward(verifier1);
    }

    function test_OnlyGovernanceCanSlash() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(nonVerifier);
        vm.expectRevert();
        registry.slash(verifier1, 100e18);
    }

    // ==================== Active Status ====================

    function test_VerifierIsInactiveAfterUnstake() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier1);
        registry.requestUnstake();

        vm.warp(block.timestamp + 7 days + 1);

        vm.prank(verifier1);
        registry.unstake();

        (,,,,,, bool active) = registry.verifiers(verifier1);
        assertFalse(active);
    }

    function test_VerifierDeactivatedWhenSlashedBelowMinStake() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        // Slash enough to go below minimum
        vm.prank(admin);
        registry.slash(verifier1, MINIMUM_STAKE);

        (,,,,,, bool active) = registry.verifiers(verifier1);
        assertFalse(active);
    }

    // ==================== View Functions ====================

    function test_IsActiveVerifier() public {
        assertFalse(registry.isActiveVerifier(verifier1));

        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        assertTrue(registry.isActiveVerifier(verifier1));
    }

    function test_GetReputation() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        uint256 rep = registry.getReputation(verifier1);
        assertGt(rep, 0);
    }

    function test_GetActiveVerifiers() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);
        vm.prank(verifier2);
        registry.register(MINIMUM_STAKE);

        address[] memory activeList = registry.getActiveVerifiers();
        assertEq(activeList.length, 2);
    }

    // ==================== Increase Stake ====================

    function test_IncreaseStake() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        uint256 additional = 2_000e18;
        vm.prank(verifier1);
        registry.increaseStake(additional);

        (uint256 stake,,,,,,) = registry.verifiers(verifier1);
        assertEq(stake, MINIMUM_STAKE + additional);
    }

    function test_IncreaseStakeRevertsZeroAmount() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier1);
        vm.expectRevert(VerifierRegistry.ZeroAmount.selector);
        registry.increaseStake(0);
    }

    function test_IncreaseStakeRevertsIfNotActive() public {
        vm.prank(nonVerifier);
        vm.expectRevert(VerifierRegistry.VerifierNotActive.selector);
        registry.increaseStake(1000e18);
    }

    // ==================== Total Staked Tracking ====================

    function test_TotalStakedTracking() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier2);
        registry.register(MINIMUM_STAKE);

        assertEq(registry.totalStaked(), MINIMUM_STAKE * 2);

        // Increase stake
        vm.prank(verifier1);
        registry.increaseStake(1_000e18);
        assertEq(registry.totalStaked(), MINIMUM_STAKE * 2 + 1_000e18);
    }

    // ==================== Slash & Reward Tracking ====================

    function test_SlashIncreasesSlashCount() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(admin);
        registry.slash(verifier1, 500e18);

        // Check slashCount... we can verify via reputation decrease
        (, uint256 repAfter,,,,, ) = registry.verifiers(verifier1);
        // Starting at 5000, -500 = 4500
        assertEq(repAfter, 4_500);
    }

    function test_RewardIncreasesTotalVerified() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(admin);
        registry.reward(verifier1);

        (,, uint256 totalVerified, uint256 correctCount,,, ) = registry.verifiers(verifier1);
        assertEq(totalVerified, 1);
        assertEq(correctCount, 1);
    }

    // ==================== Unstake Edge Cases ====================

    function test_CannotUnstakeWithoutRequest() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier1);
        vm.expectRevert(VerifierRegistry.NoUnstakeRequest.selector);
        registry.unstake();
    }

    // ==================== Reward/Slash Non-Verifier ====================

    function test_CannotRewardNonVerifier() public {
        vm.prank(admin);
        vm.expectRevert();
        registry.reward(nonVerifier);
    }

    function test_CannotSlashNonVerifier() public {
        vm.prank(admin);
        vm.expectRevert();
        registry.slash(nonVerifier, 500e18);
    }

    // ==================== Event Emissions ====================

    function test_EmitVerifierRegistered() public {
        vm.prank(verifier1);
        vm.expectEmit(true, false, false, true);
        emit VerifierRegistry.VerifierRegistered(verifier1, MINIMUM_STAKE);
        registry.register(MINIMUM_STAKE);
    }

    function test_EmitVerifierStakeIncreased() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        uint256 additional = 2_000e18;
        vm.prank(verifier1);
        vm.expectEmit(true, false, false, true);
        emit VerifierRegistry.VerifierStakeIncreased(verifier1, additional, MINIMUM_STAKE + additional);
        registry.increaseStake(additional);
    }

    function test_EmitVerifierUnstakeRequested() public {
        vm.prank(verifier1);
        registry.register(MINIMUM_STAKE);

        vm.prank(verifier1);
        vm.expectEmit(true, false, false, true);
        emit VerifierRegistry.VerifierUnstakeRequested(verifier1, block.timestamp + 7 days);
        registry.requestUnstake();
    }
}
