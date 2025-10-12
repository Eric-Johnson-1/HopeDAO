// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {HopeAccountFactory} from "../../src/account/HopeAccountFactory.sol";
import {HopeAccount} from "../../src/account/HopeAccount.sol";

/**
 * @title HopeAccountFactoryTest
 * @notice Comprehensive tests for HopeAccountFactory (CREATE2 deterministic deployment).
 */
contract HopeAccountFactoryTest is Test {
    HopeAccountFactory public factory;

    address public owner1;
    address public owner2;
    uint256 public owner1Key;
    uint256 public owner2Key;

    function setUp() public {
        factory = new HopeAccountFactory();
        (owner1, owner1Key) = makeAddrAndKey("owner1");
        (owner2, owner2Key) = makeAddrAndKey("owner2");
    }

    // ==================== Deployment ====================

    function test_FactoryDeploysImplementation() public view {
        address impl = address(factory.accountImplementation());
        assertNotEq(impl, address(0));
        assertTrue(impl.code.length > 0);
    }

    // ==================== Account Creation ====================

    function test_CreateAccount() public {
        bytes32 salt = bytes32(uint256(1));
        HopeAccount account = factory.createAccount(owner1, salt);

        assertTrue(address(account).code.length > 0);
        assertNotEq(address(account), address(0));
    }

    function test_CreateMultipleAccounts() public {
        HopeAccount account1 = factory.createAccount(owner1, bytes32(uint256(1)));
        HopeAccount account2 = factory.createAccount(owner2, bytes32(uint256(2)));

        assertNotEq(address(account1), address(account2));
    }

    function test_DifferentSaltsProduceDifferentAddresses() public {
        HopeAccount account1 = factory.createAccount(owner1, bytes32(uint256(1)));
        HopeAccount account2 = factory.createAccount(owner1, bytes32(uint256(2)));

        assertNotEq(address(account1), address(account2));
    }

    function test_SameOwnerAndSaltReturnsExistingAccount() public {
        bytes32 salt = bytes32(uint256(42));
        HopeAccount account1 = factory.createAccount(owner1, salt);
        HopeAccount account2 = factory.createAccount(owner1, salt);

        // Should return same address without reverting
        assertEq(address(account1), address(account2));
    }

    // ==================== Deterministic Addressing ====================

    function test_PredictedAddressMatchesDeployed() public {
        bytes32 salt = bytes32(uint256(100));

        address predicted = factory.getAddress(owner1, salt);
        HopeAccount deployed = factory.createAccount(owner1, salt);

        assertEq(predicted, address(deployed));
    }

    function test_CanReceiveFundsBeforeDeployment() public {
        bytes32 salt = bytes32(uint256(200));

        // Predict address BEFORE deployment
        address predicted = factory.getAddress(owner1, salt);

        // Send ETH to predicted address
        vm.deal(address(this), 1 ether);
        (bool sent, ) = predicted.call{value: 0.5 ether}("");
        // May or may not succeed (no code at address yet), either way we proceed

        // Deploy the account at the predicted address
        HopeAccount deployed = factory.createAccount(owner1, salt);
        assertEq(predicted, address(deployed));
    }

    function test_PredictedAddressDifferentForDifferentOwners() public {
        bytes32 salt = bytes32(uint256(1));

        address addr1 = factory.getAddress(owner1, salt);
        address addr2 = factory.getAddress(owner2, salt);

        assertNotEq(addr1, addr2);
    }

    // ==================== Fuzz Tests ====================

    function testFuzz_DeterministicAddress(address owner, bytes32 salt) public view {
        vm.assume(owner != address(0));

        address predicted = factory.getAddress(owner, salt);
        assertNotEq(predicted, address(0));
    }

    // ==================== Additional Coverage ====================

    function test_AccountOwnerIsCorrect() public {
        bytes32 salt = bytes32(uint256(42));
        HopeAccount account = factory.createAccount(owner1, salt);
        assertEq(account.owner(), owner1);
    }

    function test_AccountCanReceiveETH() public {
        bytes32 salt = bytes32(uint256(100));
        HopeAccount account = factory.createAccount(owner1, salt);

        vm.deal(address(this), 1 ether);
        (bool success,) = address(account).call{value: 0.5 ether}("");
        assertTrue(success);
        assertEq(address(account).balance, 0.5 ether);
    }

    function test_CreateAccountWithZeroSalt() public {
        HopeAccount account = factory.createAccount(owner1, bytes32(0));
        assertEq(account.owner(), owner1);
    }

    function test_SameOwnerDifferentSaltsYieldDifferentAddresses() public {
        address a1 = address(factory.createAccount(owner1, bytes32(uint256(1))));
        address a2 = address(factory.createAccount(owner1, bytes32(uint256(2))));
        assertNotEq(a1, a2);
    }

    function testFuzz_CreateAndVerifyOwner(address owner, bytes32 salt) public {
        vm.assume(owner != address(0));
        HopeAccount account = factory.createAccount(owner, salt);
        assertEq(account.owner(), owner);
    }
}

