// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title DonationReceipt
 * @author HopeDAO Team
 * @notice Soulbound ERC-1155 NFT representing donation receipts on the HopeDAO platform.
 * @dev Each token ID corresponds to a donation tier. Tokens are non-transferable (soulbound)
 *      to prevent speculation and ensure donation records remain with the original donor.
 *
 *      Donation Tiers:
 *      - Tier 1 (ID: 1): Supporter       — donated ≥ 1 USDC
 *      - Tier 2 (ID: 2): Patron          — donated ≥ 100 USDC
 *      - Tier 3 (ID: 3): Champion        — donated ≥ 1,000 USDC
 *      - Tier 4 (ID: 4): Guardian        — donated ≥ 10,000 USDC
 *      - Tier 5 (ID: 5): Legend          — donated ≥ 100,000 USDC
 */
contract DonationReceipt is ERC1155, AccessControl {
    using Strings for uint256;

    /// @notice Role that can mint donation receipts (assigned to Campaign contracts)
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    /// @notice Base URI for token metadata (IPFS)
    string private _baseTokenURI;

    /// @notice Mapping from donor address to campaign ID to total donated amount (in USDC, 6 decimals)
    mapping(address => mapping(uint256 => uint256)) public donorCampaignTotal;

    /// @notice Mapping from donor address to overall total donated amount
    mapping(address => uint256) public donorTotalDonated;

    /// @notice Total number of unique donors
    uint256 public totalDonors;

    /// @notice Mapping tracking whether an address has ever donated
    mapping(address => bool) private _isDonor;

    /// @notice Donation tier thresholds (in USDC base units, 6 decimals)
    uint256[5] public tierThresholds = [
        1e6,      // Tier 1: 1 USDC
        100e6,    // Tier 2: 100 USDC
        1_000e6,  // Tier 3: 1,000 USDC
        10_000e6, // Tier 4: 10,000 USDC
        100_000e6 // Tier 5: 100,000 USDC
    ];

    // ==================== Events ====================

    /// @notice Emitted when a donation receipt is minted
    event ReceiptMinted(address indexed donor, uint256 indexed campaignId, uint256 tier, uint256 amount);

    /// @notice Emitted when the base URI is updated
    event BaseURIUpdated(string newBaseURI);

    // ==================== Errors ====================

    /// @notice Thrown when attempting to transfer a soulbound token
    error SoulboundTransferBlocked();

    /// @notice Thrown when providing a zero address
    error ZeroAddress();

    /// @notice Thrown when providing a zero amount
    error ZeroAmount();

}
