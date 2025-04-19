// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {QuadraticFunding} from "../../src/libraries/QuadraticFunding.sol";

/**
 * @title QuadraticFundingHarness
 * @notice Wrapper that exposes internal library functions for testing.
 */
contract QuadraticFundingHarness {
    function calculateMatch(uint256[] memory contributions) external pure returns (uint256) {
        return QuadraticFunding.calculateMatch(contributions);
    }

    function distributeMatchingPool(
        uint256[][] memory projectContributions,
        uint256 matchingPool
    ) external pure returns (uint256[] memory) {
        return QuadraticFunding.distributeMatchingPool(projectContributions, matchingPool);
    }

    function sqrt(uint256 x) external pure returns (uint256) {
        return QuadraticFunding.sqrt(x);
    }
}

/**
 * @title QuadraticFundingTest
 * @notice Unit and fuzz tests for the QuadraticFunding library.
 *         Verifies the CLR mechanism, sqrt correctness, and pool distribution logic.
 */
contract QuadraticFundingTest is Test {
    QuadraticFundingHarness public qf;

    function setUp() public {
        qf = new QuadraticFundingHarness();
    }

    // ==================== sqrt() ====================

    function test_SqrtZero() public view {
        assertEq(qf.sqrt(0), 0);
    }

    function test_SqrtOne() public view {
        assertEq(qf.sqrt(1), 1);
    }

    function test_SqrtSmallValues() public view {
        assertEq(qf.sqrt(2), 1);
        assertEq(qf.sqrt(3), 1);
        assertEq(qf.sqrt(4), 2);
        assertEq(qf.sqrt(9), 3);
    }

    function test_SqrtPerfectSquares() public view {
        assertEq(qf.sqrt(16), 4);
        assertEq(qf.sqrt(100), 10);
        assertEq(qf.sqrt(10000), 100);
        assertEq(qf.sqrt(1e18), 1e9);
    }

    function test_SqrtNonPerfectSquares() public view {
        // sqrt(5) = 2 (integer floor)
        assertEq(qf.sqrt(5), 2);
        // sqrt(8) = 2
        assertEq(qf.sqrt(8), 2);
        // sqrt(15) = 3
        assertEq(qf.sqrt(15), 3);
    }

    function test_SqrtLargeValue() public view {
        // sqrt(1e36) = 1e18
        assertEq(qf.sqrt(1e36), 1e18);
    }

    function testFuzz_SqrtMonotonicity(uint128 a, uint128 b) public view {
        // Ensure a <= b, then sqrt(a) <= sqrt(b)
        uint256 x = uint256(a);
        uint256 y = uint256(b);
        if (x > y) (x, y) = (y, x);
        assertLe(qf.sqrt(x), qf.sqrt(y));
    }

    function testFuzz_SqrtBounds(uint128 input) public view {
        uint256 x = uint256(input);
        uint256 root = qf.sqrt(x);
        // root^2 <= x < (root+1)^2
        assertLe(root * root, x);
        if (root < type(uint128).max) {
            assertGt((root + 1) * (root + 1), x);
        }
    }

    // ==================== calculateMatch() ====================

    function test_SingleContribution_MatchIsZero() public view {
        // With a single donor, match = sqrt(c)^2 - c = c - c = 0
        uint256[] memory contributions = new uint256[](1);
        contributions[0] = 100 ether;

        uint256 match_ = qf.calculateMatch(contributions);
        assertEq(match_, 0);
    }

    function test_TwoEqualContributions() public view {
        // Two equal contributions of 100 ETH each:
        // sum(sqrt(c*1e18)) = 2 * sqrt(100e18) = 2 * 10e9 = 20e9
        // squaredSum = (20e9)^2 / 1e18 = 400e18 / 1e18 = 400
        // sumOfContributions = 200
        // match = 400 - 200 = 200 ETH
        uint256[] memory contributions = new uint256[](2);
        contributions[0] = 100 ether;
        contributions[1] = 100 ether;

        uint256 match_ = qf.calculateMatch(contributions);
        assertEq(match_, 200 ether);
    }

    function test_MultipleSmallVsOneLarge() public view {
        // QF should amplify broad community support:
        // Project A: 100 donors × 1 ETH = 100 ETH total
        // Project B: 1 donor × 100 ETH = 100 ETH total
        // Project A should get a larger match

        uint256[] memory manySmall = new uint256[](100);
        for (uint256 i = 0; i < 100; i++) {
            manySmall[i] = 1 ether;
        }

        uint256[] memory oneLarge = new uint256[](1);
        oneLarge[0] = 100 ether;

        uint256 matchSmall = qf.calculateMatch(manySmall);
        uint256 matchLarge = qf.calculateMatch(oneLarge);

        // matchLarge should be 0 (single donor), matchSmall should be much larger
        assertEq(matchLarge, 0);
        assertGt(matchSmall, 0);
        assertGt(matchSmall, matchLarge);
    }

    function test_ZeroContributionsSkipped() public view {
        // Zero-amount contributions should be ignored
        uint256[] memory contributions = new uint256[](3);
        contributions[0] = 100 ether;
        contributions[1] = 0; // Skipped
        contributions[2] = 100 ether;

        uint256 match_ = qf.calculateMatch(contributions);
        // Same as 2 contributions of 100 ETH
        assertEq(match_, 200 ether);
    }

    function test_EmptyContributionsRevert() public {
        uint256[] memory contributions = new uint256[](0);
        vm.expectRevert(QuadraticFunding.EmptyContributions.selector);
        qf.calculateMatch(contributions);
    }

    function test_AllZeroContributions() public view {
        // All zero contributions — match should be 0
        uint256[] memory contributions = new uint256[](3);
        contributions[0] = 0;
        contributions[1] = 0;
        contributions[2] = 0;

        uint256 match_ = qf.calculateMatch(contributions);
        assertEq(match_, 0);
    }

    // ==================== distributeMatchingPool() ====================

    function test_DistributeMatchingPool_SingleProject() public view {
        // One project should get the entire pool (if it has match > 0)
        uint256[][] memory projects = new uint256[][](1);
        projects[0] = new uint256[](2);
        projects[0][0] = 50 ether;
        projects[0][1] = 50 ether;

        uint256 pool = 1000 ether;
        uint256[] memory allocations = qf.distributeMatchingPool(projects, pool);

        assertEq(allocations.length, 1);
        assertEq(allocations[0], pool);
    }

    function test_DistributeMatchingPool_MultiProject() public view {
        // Two projects — pool distributed proportionally to raw matches
        uint256[][] memory projects = new uint256[][](2);

        // Project 0: many small donations (more match)
        projects[0] = new uint256[](10);
        for (uint256 i = 0; i < 10; i++) {
            projects[0][i] = 10 ether;
        }

        // Project 1: one large donation (less match)
        projects[1] = new uint256[](2);
        projects[1][0] = 50 ether;
        projects[1][1] = 50 ether;

        uint256 pool = 1000 ether;
        uint256[] memory allocations = qf.distributeMatchingPool(projects, pool);

        assertEq(allocations.length, 2);
        // Project 0 should get more than project 1 (more donors)
        assertGt(allocations[0], allocations[1]);
        // Total allocations should not exceed pool
        assertLe(allocations[0] + allocations[1], pool);
    }

    function test_DistributeMatchingPool_EmptyProject() public view {
        // Project with no contributions gets zero allocation
        uint256[][] memory projects = new uint256[][](2);
        projects[0] = new uint256[](2);
        projects[0][0] = 50 ether;
        projects[0][1] = 50 ether;
        projects[1] = new uint256[](0); // Empty

        uint256 pool = 1000 ether;
        uint256[] memory allocations = qf.distributeMatchingPool(projects, pool);

        assertEq(allocations.length, 2);
        assertEq(allocations[0], pool); // All goes to project 0
        assertEq(allocations[1], 0);
    }

    function test_DistributeMatchingPool_AllSingleDonors() public view {
        // All projects have single donors — all matches are 0, no allocation
        uint256[][] memory projects = new uint256[][](3);
        for (uint256 i = 0; i < 3; i++) {
            projects[i] = new uint256[](1);
            projects[i][0] = 100 ether;
        }

        uint256[] memory allocations = qf.distributeMatchingPool(projects, 1000 ether);
        for (uint256 i = 0; i < 3; i++) {
            assertEq(allocations[i], 0);
        }
    }
}
