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

    /**
     * @notice Deploys the DonationReceipt contract.
     * @param admin The address that will be granted the default admin role.
     * @param baseURI The base URI for token metadata.
     */
    constructor(address admin, string memory baseURI) ERC1155(baseURI) {
        if (admin == address(0)) revert ZeroAddress();

        _baseTokenURI = baseURI;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    // ==================== Core Functions ====================

    /**
     * @notice Records a donation and mints the appropriate tier NFT if a new tier is reached.
     * @param donor The address of the donor.
     * @param campaignId The ID of the campaign being donated to.
     * @param amount The donation amount in USDC base units (6 decimals).
     */
    function recordDonation(
        address donor,
        uint256 campaignId,
        uint256 amount
    ) external onlyRole(MINTER_ROLE) {
        if (donor == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        // Track if this is a new donor
        if (!_isDonor[donor]) {
            _isDonor[donor] = true;
            totalDonors++;
        }

        // Update donation totals
        uint256 previousTotal = donorTotalDonated[donor];
        donorCampaignTotal[donor][campaignId] += amount;
        donorTotalDonated[donor] += amount;
        uint256 newTotal = donorTotalDonated[donor];

        // Check if donor has reached a new tier and mint the corresponding NFT
        for (uint256 i = 0; i < tierThresholds.length; i++) {
            uint256 tierId = i + 1;
            // Mint only if the donor just crossed this tier threshold
            if (previousTotal < tierThresholds[i] && newTotal >= tierThresholds[i]) {
                _mint(donor, tierId, 1, "");
                emit ReceiptMinted(donor, campaignId, tierId, amount);
            }
        }
    }

    /**
     * @notice Returns the current tier of a donor based on their total donations.
     * @param donor The donor address.
     * @return tier The highest tier achieved (0 if no donations).
     */
    function getDonorTier(address donor) external view returns (uint256 tier) {
        uint256 total = donorTotalDonated[donor];
        for (uint256 i = tierThresholds.length; i > 0; i--) {
            if (total >= tierThresholds[i - 1]) {
                return i;
            }
        }
        return 0;
    }

    /**
     * @notice Returns the URI for a given token ID.
     * @param tokenId The token ID.
     * @return The full URI string.
     */
    function uri(uint256 tokenId) public view override returns (string memory) {
        return string(abi.encodePacked(_baseTokenURI, tokenId.toString(), ".json"));
    }

    /**
     * @notice Updates the base URI for token metadata.
     * @param newBaseURI The new base URI.
     */
    function setBaseURI(string memory newBaseURI) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _baseTokenURI = newBaseURI;
        emit BaseURIUpdated(newBaseURI);
    }

    // ==================== Soulbound Enforcement ====================

    /**
     * @dev Override to prevent transfers — tokens are soulbound (non-transferable).
     *      Minting (from == address(0)) is allowed; all other transfers are blocked.
     */
    function _update(
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory values
    ) internal override {
        // Allow minting only (from == address(0))
        if (from != address(0) && to != address(0)) {
            revert SoulboundTransferBlocked();
        }
        super._update(from, to, ids, values);
    }

    // ==================== Interface Support ====================

    /**
     * @dev Override to resolve AccessControl and ERC1155 interface conflicts.
     */
    function supportsInterface(bytes4 interfaceId) public view override(ERC1155, AccessControl) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
