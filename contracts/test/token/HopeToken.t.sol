// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {HopeToken} from "../../src/token/HopeToken.sol";

/**
 * @title HopeTokenTest
 * @notice Unit tests for the HopeToken contract.
 */
contract HopeTokenTest is Test {
    HopeToken public token;
    address public owner;
    address public alice;
    address public bob;

    function setUp() public {
        owner = makeAddr("owner");
        alice = makeAddr("alice");
        bob = makeAddr("bob");

        vm.prank(owner);
        token = new HopeToken(owner);
    }

    // ==================== Deployment ====================

    function test_InitialState() public view {
        assertEq(token.name(), "HOPE Token");
        assertEq(token.symbol(), "HOPE");
        assertEq(token.decimals(), 18);
        assertEq(token.totalSupply(), token.MAX_SUPPLY());
        assertEq(token.balanceOf(owner), token.MAX_SUPPLY());
        assertEq(token.owner(), owner);
    }

    function test_MaxSupplyConstant() public view {
        assertEq(token.MAX_SUPPLY(), 1_000_000_000 ether);
    }

    // ==================== Transfers ====================

    function test_Transfer() public {
        uint256 amount = 1000 ether;
        vm.prank(owner);
        token.transfer(alice, amount);

        assertEq(token.balanceOf(alice), amount);
        assertEq(token.balanceOf(owner), token.MAX_SUPPLY() - amount);
    }

    function test_TransferFrom() public {
        uint256 amount = 500 ether;
        vm.prank(owner);
        token.approve(alice, amount);

        vm.prank(alice);
        token.transferFrom(owner, bob, amount);

        assertEq(token.balanceOf(bob), amount);
    }

    // ==================== Voting ====================

    function test_DelegateAndGetVotes() public {
        uint256 amount = 10_000 ether;
        vm.prank(owner);
        token.transfer(alice, amount);

        // Self-delegate to activate voting power
        vm.prank(alice);
        token.delegate(alice);

        // Move to next block for checkpoint
        vm.roll(block.number + 1);

        assertEq(token.getVotes(alice), amount);
    }

}
