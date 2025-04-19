// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {HopeToken} from "../src/token/HopeToken.sol";
import {DonationReceipt} from "../src/token/DonationReceipt.sol";
import {Campaign} from "../src/core/Campaign.sol";
import {CampaignFactory} from "../src/core/CampaignFactory.sol";
import {Treasury} from "../src/core/Treasury.sol";
import {HopeGovernor} from "../src/governance/HopeGovernor.sol";
import {HopeTimelock} from "../src/governance/HopeTimelock.sol";
import {VerifierRegistry} from "../src/governance/VerifierRegistry.sol";
import {HopeAccountFactory} from "../src/account/HopeAccountFactory.sol";
import {HopePaymaster} from "../src/account/HopePaymaster.sol";
import {TimelockController} from "@openzeppelin/contracts/governance/TimelockController.sol";
import {IVotes} from "@openzeppelin/contracts/governance/utils/IVotes.sol";

/**
 * @title DeployAll
 * @author HopeDAO Team
 * @notice Deployment script for the full HopeDAO contract suite.
 * @dev Deployment order:
 *      1. HopeToken (governance token)
 *      2. HopeTimelock (governance execution delay)
 *      3. HopeGovernor (DAO governance)
 *      4. Treasury (DAO treasury)
 *      5. CampaignFactory (campaign management)
 *      6. DonationReceipt (soulbound NFTs)
 *      7. VerifierRegistry (verifier staking)
 *      8. HopeAccountFactory (ERC-4337 smart accounts)
 *      9. HopePaymaster (gas sponsorship)
 *      10. Wire up roles and permissions
 */
contract DeployAll is Script {
    // Deployed contract addresses
    HopeToken public hopeToken;
    HopeTimelock public hopeTimelock;
    HopeGovernor public hopeGovernor;
    Treasury public treasury;
    CampaignFactory public campaignFactory;
    DonationReceipt public donationReceipt;
    VerifierRegistry public verifierRegistry;
    HopeAccountFactory public accountFactory;
    HopePaymaster public paymaster;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        address guardian = vm.envOr("GUARDIAN_ADDRESS", deployer);

        console2.log("Deployer:", deployer);
        console2.log("Guardian:", guardian);

        vm.startBroadcast(deployerPrivateKey);

        // ==================== 1. Deploy HOPE Token ====================
        hopeToken = new HopeToken(deployer);
        console2.log("HopeToken deployed:", address(hopeToken));

        // ==================== 2. Deploy Timelock ====================
        address[] memory proposers = new address[](1);
        address[] memory executors = new address[](1);
        proposers[0] = address(0); // Will be set to Governor later
        executors[0] = address(0); // Open execution
        hopeTimelock = new HopeTimelock(proposers, executors, deployer);
        console2.log("HopeTimelock deployed:", address(hopeTimelock));

        // ==================== 3. Deploy Governor ====================
        hopeGovernor = new HopeGovernor(
            IVotes(address(hopeToken)),
            TimelockController(payable(address(hopeTimelock)))
        );
        console2.log("HopeGovernor deployed:", address(hopeGovernor));

        // ==================== 4. Deploy Treasury ====================
        uint256 dailyLimit = 100 ether; // 100 ETH daily limit
        treasury = new Treasury(address(hopeTimelock), guardian, dailyLimit);
        console2.log("Treasury deployed:", address(treasury));

        // ==================== 5. Deploy CampaignFactory ====================
        uint256 initialFeeRate = 50; // 0.5%
        campaignFactory = new CampaignFactory(address(hopeTimelock), address(treasury), initialFeeRate);
        console2.log("CampaignFactory deployed:", address(campaignFactory));

        // ==================== 6. Deploy DonationReceipt ====================
        donationReceipt = new DonationReceipt(
            address(hopeTimelock),
            "ipfs://QmHopeDAODonationReceipts/"
        );
        console2.log("DonationReceipt deployed:", address(donationReceipt));

        // ==================== 7. Deploy VerifierRegistry ====================
        verifierRegistry = new VerifierRegistry(hopeToken, address(hopeTimelock));
        console2.log("VerifierRegistry deployed:", address(verifierRegistry));

        // ==================== 8. Deploy HopeAccountFactory (ERC-4337) ====================
        accountFactory = new HopeAccountFactory();
        console2.log("HopeAccountFactory deployed:", address(accountFactory));
        console2.log("  -> Account implementation:", address(accountFactory.accountImplementation()));

        // ==================== 9. Deploy HopePaymaster (ERC-4337) ====================
        address entryPoint = vm.envOr("ENTRYPOINT_ADDRESS", address(0x0000000071727De22E5E9d8BAf0edAc6f37da032)); // v0.7 canonical
        uint256 userDailyLimit = 0.01 ether; // 0.01 ETH gas per user per day
        uint256 globalDailyLimit = 1 ether;  // 1 ETH gas budget per day
        paymaster = new HopePaymaster(entryPoint, deployer, deployer, userDailyLimit, globalDailyLimit);
        console2.log("HopePaymaster deployed:", address(paymaster));

        // ==================== 10. Wire up permissions ====================

        // Grant Governor the proposer role on Timelock
        hopeTimelock.grantRole(hopeTimelock.PROPOSER_ROLE(), address(hopeGovernor));

        // Grant CampaignFactory as operator (initially deployer manages until governance takes over)
        campaignFactory.setOperator(deployer, true);

        // Set donation receipt on factory
        campaignFactory.setDonationReceipt(address(donationReceipt));

        vm.stopBroadcast();

        // ==================== Log Summary ====================
        console2.log("\n========== Deployment Summary ==========");
        console2.log("HopeToken:           ", address(hopeToken));
        console2.log("HopeTimelock:        ", address(hopeTimelock));
        console2.log("HopeGovernor:        ", address(hopeGovernor));
        console2.log("Treasury:            ", address(treasury));
        console2.log("CampaignFactory:     ", address(campaignFactory));
        console2.log("DonationReceipt:     ", address(donationReceipt));
        console2.log("VerifierRegistry:    ", address(verifierRegistry));
        console2.log("HopeAccountFactory:  ", address(accountFactory));
        console2.log("HopePaymaster:       ", address(paymaster));
        console2.log("=========================================\n");
    }
}
