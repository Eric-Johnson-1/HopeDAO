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
}
}
