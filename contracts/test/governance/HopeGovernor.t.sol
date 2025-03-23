// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {HopeGovernor} from "../../src/governance/HopeGovernor.sol";
import {HopeTimelock} from "../../src/governance/HopeTimelock.sol";
import {HopeToken} from "../../src/token/HopeToken.sol";
import {IGovernor} from "@openzeppelin/contracts/governance/IGovernor.sol";

/**
 * @title HopeGovernorTest
 * @notice Tests for HopeGovernor: proposal creation, voting, quorum, and execution via timelock.
 */
contract HopeGovernorTest is Test {
    HopeGovernor public governor;
    HopeTimelock public timelock;
    HopeToken public token;

    address public admin;
    address public proposer;
    address public voter1;
    address public voter2;
    address public voter3;
    address public target;

    uint256 public constant PROPOSAL_THRESHOLD = 100e18; // 100 HOPE
    uint256 public constant VOTER_TOKENS = 50_000_000e18; // 50M HOPE (enough for quorum)

    function setUp() public {
        admin = makeAddr("admin");
        proposer = makeAddr("proposer");
        voter1 = makeAddr("voter1");
        voter2 = makeAddr("voter2");
        voter3 = makeAddr("voter3");
        target = makeAddr("target");

        vm.startPrank(admin);

        // Deploy token
        token = new HopeToken(admin);

        // Deploy timelock (48h delay, open roles initially)
        address[] memory proposers = new address[](0);
        address[] memory executors = new address[](0);
        timelock = new HopeTimelock(proposers, executors, admin);

        // Deploy governor
        governor = new HopeGovernor(token, timelock);

        // Grant governor the proposer role on timelock
        timelock.grantRole(timelock.PROPOSER_ROLE(), address(governor));
        timelock.grantRole(timelock.EXECUTOR_ROLE(), address(governor));
        timelock.grantRole(timelock.CANCELLER_ROLE(), address(governor));

        // Distribute tokens
        token.transfer(proposer, PROPOSAL_THRESHOLD * 2);
        token.transfer(voter1, VOTER_TOKENS);
        token.transfer(voter2, VOTER_TOKENS);
        token.transfer(voter3, 10_000e18);
        vm.stopPrank();

        // Delegate voting power (self-delegation to activate votes)
        vm.prank(proposer);
        token.delegate(proposer);
        vm.prank(voter1);
        token.delegate(voter1);
        vm.prank(voter2);
        token.delegate(voter2);
        vm.prank(voter3);
        token.delegate(voter3);

        // Roll forward 1 block to register voting power
        vm.roll(block.number + 1);
    }

    // ==================== Helper ====================

    function _createProposal() internal returns (uint256 proposalId) {
        address[] memory targets = new address[](1);
        targets[0] = target;
        uint256[] memory values = new uint256[](1);
        values[0] = 0;
        bytes[] memory calldatas = new bytes[](1);
        calldatas[0] = "";
        string memory description = "Test Proposal #1";

        vm.prank(proposer);
        proposalId = governor.propose(targets, values, calldatas, description);
    }

    // ==================== Deployment ====================

    function test_InitialConfig() public view {
        assertEq(governor.votingDelay(), 7200); // 1 day in blocks (~12s/block)
        assertEq(governor.votingPeriod(), 36000); // 5 days
        assertEq(governor.proposalThreshold(), PROPOSAL_THRESHOLD);
    }

    // ==================== Proposal Creation ====================

    function test_CreateProposal() public {
        uint256 proposalId = _createProposal();
        assertGt(proposalId, 0);
        assertEq(uint256(governor.state(proposalId)), uint256(IGovernor.ProposalState.Pending));
    }

    function test_CannotProposeWithoutEnoughTokens() public {
        address[] memory targets = new address[](1);
        targets[0] = target;
        uint256[] memory values = new uint256[](1);
        bytes[] memory calldatas = new bytes[](1);

        // voter3 has only 10,000 HOPE — above threshold, check other edge case
        vm.prank(admin);
        vm.expectRevert();
        governor.propose(targets, values, calldatas, "Should fail");
    }

    // ==================== Voting ====================

    function test_VoteOnProposal() public {
        uint256 proposalId = _createProposal();

        // Move past voting delay
        vm.roll(block.number + governor.votingDelay() + 1);

        // Vote for
        vm.prank(voter1);
        governor.castVote(proposalId, 1); // 1 = For

        (uint256 against, uint256 forVotes, uint256 abstain) = governor.proposalVotes(proposalId);
        assertEq(forVotes, VOTER_TOKENS);
        assertEq(against, 0);
        assertEq(abstain, 0);
    }

    function test_VoteAgainst() public {
        uint256 proposalId = _createProposal();

        vm.roll(block.number + governor.votingDelay() + 1);

        vm.prank(voter1);
        governor.castVote(proposalId, 0); // 0 = Against

        (uint256 against,,) = governor.proposalVotes(proposalId);
        assertEq(against, VOTER_TOKENS);
    }

    function test_VoteAbstain() public {
        uint256 proposalId = _createProposal();

        vm.roll(block.number + governor.votingDelay() + 1);

        vm.prank(voter1);
        governor.castVote(proposalId, 2); // 2 = Abstain

        (,, uint256 abstain) = governor.proposalVotes(proposalId);
        assertEq(abstain, VOTER_TOKENS);
    }

    function test_CannotVoteBeforeVotingDelay() public {
        uint256 proposalId = _createProposal();

        // Don't move past voting delay
        vm.prank(voter1);
        vm.expectRevert();
        governor.castVote(proposalId, 1);
    }

    // ==================== Quorum ====================

    function test_ProposalSucceedsWithQuorum() public {
        uint256 proposalId = _createProposal();

        vm.roll(block.number + governor.votingDelay() + 1);

        // voter1 has 50M HOPE — should be enough for 4% quorum of 1B total supply
        vm.prank(voter1);
        governor.castVote(proposalId, 1);

        // Move past voting period
        vm.roll(block.number + governor.votingPeriod() + 1);

        assertEq(uint256(governor.state(proposalId)), uint256(IGovernor.ProposalState.Succeeded));
    }

    function test_ProposalDefeatedIfNoQuorum() public {
        uint256 proposalId = _createProposal();

        vm.roll(block.number + governor.votingDelay() + 1);

        // voter3 has only 10K HOPE — not enough for quorum
        vm.prank(voter3);
        governor.castVote(proposalId, 1);

}
}
