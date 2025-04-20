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

    function test_DelegateToOther() public {
        uint256 amount = 5_000 ether;
        vm.prank(owner);
        token.transfer(alice, amount);

        vm.prank(alice);
        token.delegate(bob);

        vm.roll(block.number + 1);

        assertEq(token.getVotes(bob), amount);
        assertEq(token.getVotes(alice), 0);
    }

    // ==================== Burn ====================

    function test_Burn() public {
        uint256 burnAmount = 100 ether;
        vm.prank(owner);
        token.burn(burnAmount);

        assertEq(token.balanceOf(owner), token.MAX_SUPPLY() - burnAmount);
        assertEq(token.totalSupply(), token.MAX_SUPPLY() - burnAmount);
    }

    function test_BurnFrom() public {
        uint256 burnAmount = 200 ether;
        vm.prank(owner);
        token.approve(alice, burnAmount);

        vm.prank(alice);
        token.burnFrom(owner, burnAmount);

        assertEq(token.totalSupply(), token.MAX_SUPPLY() - burnAmount);
    }

    // ==================== Permit (ERC-2612) ====================

    function test_Permit() public {
        uint256 privateKey = 0xA11CE;
        address signer = vm.addr(privateKey);
        uint256 amount = 1000 ether;

        vm.prank(owner);
        token.transfer(signer, amount);

        uint256 deadline = block.timestamp + 1 days;
        uint256 nonce = token.nonces(signer);

        bytes32 domainSeparator = token.DOMAIN_SEPARATOR();
        bytes32 structHash = keccak256(
            abi.encode(
                keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)"),
                signer,
                bob,
                amount,
                nonce,
                deadline
            )
        );
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", domainSeparator, structHash));

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, digest);

        token.permit(signer, bob, amount, deadline, v, r, s);
        assertEq(token.allowance(signer, bob), amount);
    }

    // ==================== Fuzz Tests ====================

    function testFuzz_Transfer(uint256 amount) public {
        amount = bound(amount, 0, token.MAX_SUPPLY());
        vm.prank(owner);
        token.transfer(alice, amount);
        assertEq(token.balanceOf(alice), amount);
    }

    function testFuzz_Burn(uint256 amount) public {
        amount = bound(amount, 0, token.MAX_SUPPLY());
        vm.prank(owner);
        token.burn(amount);
        assertEq(token.totalSupply(), token.MAX_SUPPLY() - amount);
    }

    // ==================== Additional Coverage ====================

    function test_CannotTransferMoreThanBalance() public {
        vm.prank(alice);
        vm.expectRevert();
        token.transfer(bob, 1); // alice has 0 balance
    }

    function test_BurnFromRevertsWithoutAllowance() public {
        vm.prank(owner);
        token.transfer(alice, 1000e18);

        vm.prank(bob);
        vm.expectRevert();
        token.burnFrom(alice, 500e18); // bob has no allowance
    }

    function test_TransferZeroAmount() public {
        // ERC-20 spec: zero-amount transfer should succeed
        vm.prank(owner);
        token.transfer(alice, 0);
        assertEq(token.balanceOf(alice), 0);
    }

    function test_VotingPowerUpdatesOnTransfer() public {
        // owner delegates to self
        vm.prank(owner);
        token.delegate(owner);
        uint256 votesBefore = token.getVotes(owner);

        // Transfer 1000 HOPE to alice
        vm.prank(owner);
        token.transfer(alice, 1000e18);

        // alice delegates to self
        vm.prank(alice);
        token.delegate(alice);

        // owner's votes should decrease, alice's should increase
        assertEq(token.getVotes(owner), votesBefore - 1000e18);
        assertEq(token.getVotes(alice), 1000e18);
    }
}

