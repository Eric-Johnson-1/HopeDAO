// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {Treasury} from "../../src/core/Treasury.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @dev Mock ERC-20 for treasury token tests
contract MockToken is ERC20 {
    constructor() ERC20("Mock DAI", "DAI") {
        _mint(msg.sender, 1_000_000e18);
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

/// @dev Mock receiver that can accept ETH (for matching fund distribution)
contract MockReceiver {
    receive() external payable {}
}

/**
 * @title TreasuryTest
 * @notice Comprehensive tests for the Treasury contract.
 *         Covers ETH + ERC-20 deposits/withdrawals, matching fund distribution,
 *         daily limits, pause/emergency, events, access control, and edge cases.
 */
contract TreasuryTest is Test {
    Treasury public treasury;
    MockToken public token;
    MockReceiver public receiver;

    address public admin;
    address public guardian;
    address public recipient;

    function setUp() public {
        admin = makeAddr("admin");
        guardian = makeAddr("guardian");
        recipient = makeAddr("recipient");

        // Deploy mock token
        token = new MockToken();

        // Deploy mock receiver for matching funds
        receiver = new MockReceiver();

        vm.prank(admin);
        treasury = new Treasury(admin, guardian, 100 ether);

        // Fund treasury with ETH
        vm.deal(address(treasury), 1000 ether);

        // Fund treasury with mock tokens
        token.transfer(address(treasury), 10_000e18);
    }

    // ==================== Deployment ====================

    function test_InitialState() public view {
        assertTrue(treasury.hasRole(treasury.DEFAULT_ADMIN_ROLE(), admin));
        assertTrue(treasury.hasRole(treasury.GOVERNOR_ROLE(), admin));
        assertTrue(treasury.hasRole(treasury.GUARDIAN_ROLE(), guardian));
        assertEq(treasury.dailyWithdrawLimit(), 100 ether);
        assertEq(treasury.ethBalance(), 1000 ether);
    }

    function test_ConstructorRevertsZeroAdmin() public {
        vm.expectRevert(Treasury.ZeroAddress.selector);
        new Treasury(address(0), guardian, 100 ether);
    }

    function test_ConstructorRevertsZeroGuardian() public {
        vm.expectRevert(Treasury.ZeroAddress.selector);
        new Treasury(admin, address(0), 100 ether);
    }

    // ==================== ETH Deposits ====================

    function test_DepositETH() public {
        vm.deal(recipient, 10 ether);
        vm.prank(recipient);
        treasury.deposit{value: 5 ether}();

        assertEq(treasury.ethBalance(), 1005 ether);
    }

    function test_DepositETH_TracksTotalFees() public {
        uint256 feesBefore = treasury.totalFeesCollected();
        vm.deal(recipient, 10 ether);
        vm.prank(recipient);
        treasury.deposit{value: 5 ether}();
        assertEq(treasury.totalFeesCollected(), feesBefore + 5 ether);
    }

    function test_DepositRevertsZeroAmount() public {
        vm.expectRevert(Treasury.ZeroAmount.selector);
        treasury.deposit{value: 0}();
    }

    function test_ReceiveETH() public {
        vm.deal(recipient, 10 ether);
        vm.prank(recipient);
        (bool success,) = address(treasury).call{value: 5 ether}("");
        assertTrue(success);
    }

    // ==================== ERC-20 Deposits ====================

    function test_DepositERC20() public {
        uint256 amount = 500e18;
        token.mint(recipient, amount);
        vm.prank(recipient);
        token.approve(address(treasury), amount);

        vm.prank(recipient);
        treasury.depositToken(address(token), amount);

        assertEq(treasury.tokenBalance(address(token)), 10_000e18 + amount);
    }

    function test_DepositERC20_RevertsZeroAddress() public {
        vm.expectRevert(Treasury.ZeroAddress.selector);
        treasury.depositToken(address(0), 100e18);
    }

    function test_DepositERC20_RevertsZeroAmount() public {
        vm.expectRevert(Treasury.ZeroAmount.selector);
        treasury.depositToken(address(token), 0);
    }

    // ==================== ETH Withdrawals ====================

    function test_WithdrawETH() public {
        vm.prank(admin);
        treasury.withdraw(recipient, 50 ether, "Development funding");

        assertEq(recipient.balance, 50 ether);
    }

    function test_WithdrawRespectsDailyLimit() public {
        vm.prank(admin);
        treasury.withdraw(recipient, 80 ether, "First withdrawal");

        // Second withdrawal should fail (100 ether daily max)
        vm.prank(admin);
        vm.expectRevert();
        treasury.withdraw(recipient, 30 ether, "Over limit");
    }

    function test_DailyLimitResetsAfter24Hours() public {
        vm.prank(admin);
        treasury.withdraw(recipient, 80 ether, "Day 1");

        // Warp 1 day
        vm.warp(block.timestamp + 1 days);

        // Should work again
        vm.prank(admin);
        treasury.withdraw(recipient, 80 ether, "Day 2");
        assertEq(recipient.balance, 160 ether);
    }

    function test_WithdrawRevertsZeroAmount() public {
        vm.prank(admin);
        vm.expectRevert(Treasury.ZeroAmount.selector);
        treasury.withdraw(recipient, 0, "Zero");
    }

    function test_WithdrawRevertsZeroAddress() public {
        vm.prank(admin);
        vm.expectRevert(Treasury.ZeroAddress.selector);
        treasury.withdraw(address(0), 10 ether, "Zero addr");
    }

    function test_WithdrawRevertsInsufficientBalance() public {
        vm.prank(admin);
        // Set limit high enough to not interfere
        treasury.setDailyWithdrawLimit(10_000 ether);

        vm.prank(admin);
        vm.expectRevert();
        treasury.withdraw(recipient, 2000 ether, "Too much");
    }

    // ==================== ERC-20 Withdrawals ====================

    function test_WithdrawERC20() public {
        vm.prank(admin);
        treasury.withdrawToken(address(token), recipient, 1000e18, "Token withdrawal");
        assertEq(token.balanceOf(recipient), 1000e18);
    }

    function test_WithdrawERC20_RevertsZeroAddress() public {
        vm.prank(admin);
        vm.expectRevert(Treasury.ZeroAddress.selector);
        treasury.withdrawToken(address(token), address(0), 100e18, "Zero");
    }

    function test_WithdrawERC20_RevertsInsufficientBalance() public {
        vm.prank(admin);
        vm.expectRevert();
        treasury.withdrawToken(address(token), recipient, 100_000e18, "Too much");
    }

    // ==================== Matching Fund Distribution ====================

    function test_DistributeMatchingFunds_ETH() public {
        vm.prank(admin);
        treasury.setDailyWithdrawLimit(200 ether);

        vm.prank(admin);
        treasury.distributeMatchingFunds(address(receiver), address(0), 50 ether);

        assertEq(address(receiver).balance, 50 ether);
        assertEq(treasury.totalMatchingDistributed(), 50 ether);
    }

    function test_DistributeMatchingFunds_ERC20() public {
        vm.prank(admin);
        treasury.distributeMatchingFunds(address(receiver), address(token), 500e18);

        assertEq(token.balanceOf(address(receiver)), 500e18);
        assertEq(treasury.totalMatchingDistributed(), 500e18);
    }

    function test_DistributeMatchingFunds_RevertsZeroCampaign() public {
        vm.prank(admin);
        vm.expectRevert(Treasury.ZeroAddress.selector);
        treasury.distributeMatchingFunds(address(0), address(0), 10 ether);
    }

    function test_DistributeMatchingFunds_RevertsZeroAmount() public {
        vm.prank(admin);
        vm.expectRevert(Treasury.ZeroAmount.selector);
        treasury.distributeMatchingFunds(address(receiver), address(0), 0);
    }

    // ==================== Token Daily Limits ====================

    function test_SetTokenDailyLimit() public {
        vm.prank(admin);
        treasury.setTokenDailyLimit(address(token), 1000e18);
        assertEq(treasury.tokenDailyLimits(address(token)), 1000e18);
    }

    function test_TokenDailyLimitEnforced() public {
        vm.prank(admin);
        treasury.setTokenDailyLimit(address(token), 500e18);

        vm.prank(admin);
        treasury.withdrawToken(address(token), recipient, 400e18, "First");

        // Second withdrawal exceeds limit
        vm.prank(admin);
        vm.expectRevert();
        treasury.withdrawToken(address(token), recipient, 200e18, "Over");
    }

    // ==================== Pause ====================

    function test_GuardianCanPause() public {
        vm.prank(guardian);
        treasury.pause();

        vm.prank(admin);
        vm.expectRevert();
        treasury.withdraw(recipient, 10 ether, "Should fail");
    }

    function test_AdminCanUnpause() public {
        vm.prank(guardian);
        treasury.pause();

        vm.prank(admin);
        treasury.unpause();

        vm.prank(admin);
        treasury.withdraw(recipient, 10 ether, "Works again");
        assertEq(recipient.balance, 10 ether);
    }

    // ==================== Emergency ====================

    function test_EmergencyWithdraw() public {
        vm.prank(guardian);
        treasury.emergencyWithdraw(recipient, address(0), 500 ether);
        assertEq(recipient.balance, 500 ether);
    }

    function test_EmergencyWithdrawERC20() public {
        vm.prank(guardian);
        treasury.emergencyWithdraw(recipient, address(token), 1000e18);
        assertEq(token.balanceOf(recipient), 1000e18);
    }

    function test_OnlyGuardianEmergencyWithdraw() public {
        vm.prank(recipient);
        vm.expectRevert();
        treasury.emergencyWithdraw(recipient, address(0), 500 ether);
    }

    // ==================== Settings ====================

    function test_SetDailyLimit() public {
        vm.prank(admin);
        treasury.setDailyWithdrawLimit(200 ether);
        assertEq(treasury.dailyWithdrawLimit(), 200 ether);
    }

    // ==================== View Functions ====================

    function test_RemainingDailyAllowance() public {
        assertEq(treasury.remainingDailyAllowance(), 100 ether);

        vm.prank(admin);
        treasury.withdraw(recipient, 30 ether, "Partial");
        assertEq(treasury.remainingDailyAllowance(), 70 ether);
    }

    function test_RemainingDailyAllowanceResetsAfterDay() public {
        vm.prank(admin);
        treasury.withdraw(recipient, 80 ether, "Day 1");

        vm.warp(block.timestamp + 1 days);
        assertEq(treasury.remainingDailyAllowance(), 100 ether);
    }

    function test_TokenBalance() public view {
        assertEq(treasury.tokenBalance(address(token)), 10_000e18);
    }

    // ==================== Access Control ====================

    function test_OnlyGovernorCanWithdraw() public {
        vm.prank(recipient);
        vm.expectRevert();
        treasury.withdraw(recipient, 10 ether, "Unauthorized");
    }

    function test_OnlyAdminCanSetDailyLimit() public {
        vm.prank(recipient);
        vm.expectRevert();
        treasury.setDailyWithdrawLimit(999 ether);
    }

    // ==================== Event Emissions ====================

    function test_EmitFundsDeposited() public {
        vm.deal(recipient, 10 ether);
        vm.prank(recipient);
        vm.expectEmit(true, true, false, true);
        emit Treasury.FundsDeposited(recipient, address(0), 5 ether);
        treasury.deposit{value: 5 ether}();
    }

    function test_EmitFundsWithdrawn() public {
        vm.prank(admin);
        vm.expectEmit(true, true, false, true);
        emit Treasury.FundsWithdrawn(recipient, address(0), 10 ether, "Test");
        treasury.withdraw(recipient, 10 ether, "Test");
    }

    function test_EmitDailyLimitUpdated() public {
        vm.prank(admin);
        vm.expectEmit(true, false, false, true);
        emit Treasury.DailyLimitUpdated(address(0), 500 ether);
        treasury.setDailyWithdrawLimit(500 ether);
    }

    function test_EmitEmergencyWithdrawal() public {
        vm.prank(guardian);
        vm.expectEmit(true, true, false, true);
        emit Treasury.EmergencyWithdrawal(recipient, address(0), 100 ether);
        treasury.emergencyWithdraw(recipient, address(0), 100 ether);
    }
}
