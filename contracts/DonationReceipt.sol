// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract DonationReceipt is ERC1155, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    uint256 public constant BRONZE = 1;
    uint256 public constant SILVER = 2;
    uint256 public constant GOLD = 3;
    uint256 public constant PLATINUM = 4;
    uint256 public constant DIAMOND = 5;

    uint256[] public thresholds = [0.1 ether, 1 ether, 10 ether, 100 ether, 1000 ether];
    mapping(address => uint256) public totalDonated;
    mapping(address => uint256) public currentTier;
    error SoulboundToken();

    constructor(address admin) ERC1155("") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
    }

    function recordDonation(address donor, uint256 amount) external onlyRole(MINTER_ROLE) {
        totalDonated[donor] += amount;
        uint256 newTier = _calculateTier(totalDonated[donor]);
        if (newTier > currentTier[donor]) {
            _mint(donor, newTier, 1, "");
            currentTier[donor] = newTier;
        }
    }

    function _calculateTier(uint256 amount) internal view returns (uint256) {
        for (uint256 i = thresholds.length; i > 0; i--) {
            if (amount >= thresholds[i - 1]) return i;
        }
        return 0;
    }

    function _update(address from, address to, uint256[] memory ids, uint256[] memory values) internal override {
        if (from != address(0) && to != address(0)) revert SoulboundToken();
        super._update(from, to, ids, values);
    }

    function supportsInterface(bytes4 id) public view override(ERC1155, AccessControl) returns (bool) {
        return super.supportsInterface(id);
    }
}
