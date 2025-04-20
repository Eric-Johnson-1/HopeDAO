// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {ERC20Votes} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import {Nonces} from "@openzeppelin/contracts/utils/Nonces.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title HopeToken
 * @author HopeDAO Team
 * @notice ERC-20 governance token for the HopeDAO platform with voting capabilities.
 * @dev Implements ERC20Votes for on-chain governance delegation and voting power snapshots.
 *      Fixed supply of 1 billion tokens (no inflation). Supports ERC-2612 permit for gasless approvals.
 */
contract HopeToken is ERC20, ERC20Permit, ERC20Votes, Ownable {
    /// @notice Total fixed supply: 1 billion HOPE tokens (18 decimals)
    uint256 public constant MAX_SUPPLY = 1_000_000_000 ether;

    /// @notice Emitted when tokens are minted to an allocation recipient
    event AllocationMinted(address indexed recipient, uint256 amount, string category);

    /// @notice Thrown when minting would exceed the maximum supply
    error ExceedsMaxSupply(uint256 requested, uint256 available);

    /**
     * @notice Deploys the HOPE token and mints the initial supply to the deployer.
     * @param initialOwner The address that will own the contract and receive the initial supply.
     */
    constructor(address initialOwner) ERC20("HOPE Token", "HOPE") ERC20Permit("HOPE Token") Ownable(initialOwner) {
        // Mint the entire supply to the owner for distribution according to tokenomics
        _mint(initialOwner, MAX_SUPPLY);
    }

    // ==================== Overrides Required by Solidity ====================

    /**
     * @dev Override required by ERC20Votes to update vote checkpoints on transfers.
     */
    function _update(address from, address to, uint256 value) internal override(ERC20, ERC20Votes) {
        super._update(from, to, value);
    }

    /**
     * @dev Override required by ERC20Permit and ERC20Votes which both use Nonces.
     */
    function nonces(address owner) public view override(ERC20Permit, Nonces) returns (uint256) {
        return super.nonces(owner);
    }

    /**
     * @notice Burns tokens from the caller's balance.
     * @param amount The amount of tokens to burn.
     */
    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }

    /**
     * @notice Burns tokens from a specified account using an allowance.
     * @param account The account to burn tokens from.
     * @param amount The amount of tokens to burn.
     */
    function burnFrom(address account, uint256 amount) external {
        _spendAllowance(account, msg.sender, amount);
        _burn(account, amount);
    }
}
