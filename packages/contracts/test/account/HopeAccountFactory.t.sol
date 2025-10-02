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

}
