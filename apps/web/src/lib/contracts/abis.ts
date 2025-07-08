/**
 * @module contracts
 * @description Contract ABIs and typed hooks for interacting with HopeDAO smart contracts.
 *
 * ABIs are manually extracted from Foundry `out/` artifacts. When contracts change,
 * re-run `forge build` and update the ABIs here.
 *
 * Usage:
 *   import { CAMPAIGN_FACTORY_ABI, HOPE_TOKEN_ABI } from '@/lib/contracts/abis';
 */

// ==================== HopeToken ABI ====================

export const HOPE_TOKEN_ABI = [
    // ERC-20 standard
    { type: "function", name: "name", inputs: [], outputs: [{ type: "string" }], stateMutability: "view" },
    { type: "function", name: "symbol", inputs: [], outputs: [{ type: "string" }], stateMutability: "view" },
    { type: "function", name: "decimals", inputs: [], outputs: [{ type: "uint8" }], stateMutability: "view" },
    { type: "function", name: "totalSupply", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "balanceOf", inputs: [{ name: "account", type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "transfer", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }], stateMutability: "nonpayable" },
    { type: "function", name: "approve", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }], stateMutability: "nonpayable" },
    { type: "function", name: "allowance", inputs: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
    // ERC20Votes
    { type: "function", name: "delegate", inputs: [{ name: "delegatee", type: "address" }], outputs: [], stateMutability: "nonpayable" },
    { type: "function", name: "getVotes", inputs: [{ name: "account", type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
    // Events
    { type: "event", name: "Transfer", inputs: [{ name: "from", type: "address", indexed: true }, { name: "to", type: "address", indexed: true }, { name: "value", type: "uint256", indexed: false }] },
    { type: "event", name: "Approval", inputs: [{ name: "owner", type: "address", indexed: true }, { name: "spender", type: "address", indexed: true }, { name: "value", type: "uint256", indexed: false }] },
] as const;

// ==================== CampaignFactory ABI ====================

export const CAMPAIGN_FACTORY_ABI = [
    { type: "function", name: "createCampaign", inputs: [{ name: "creator", type: "address" }, { name: "paymentToken", type: "address" }, { name: "goalAmount", type: "uint256" }, { name: "deadline", type: "uint256" }, { name: "metadataURI", type: "string" }, { name: "milestoneAmounts", type: "uint256[]" }, { name: "milestoneDeadlines", type: "uint256[]" }], outputs: [{ type: "address" }], stateMutability: "nonpayable" },
    { type: "function", name: "campaigns", inputs: [{ name: "", type: "uint256" }], outputs: [{ type: "address" }], stateMutability: "view" },
    { type: "function", name: "getCampaignCount", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "getCreatorCampaigns", inputs: [{ name: "creator", type: "address" }], outputs: [{ type: "address[]" }], stateMutability: "view" },
    { type: "function", name: "feeRate", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "treasury", inputs: [], outputs: [{ type: "address" }], stateMutability: "view" },
    { type: "function", name: "donationReceipt", inputs: [], outputs: [{ type: "address" }], stateMutability: "view" },
    // Events
    { type: "event", name: "CampaignCreated", inputs: [{ name: "campaignId", type: "uint256", indexed: true }, { name: "campaign", type: "address", indexed: true }, { name: "creator", type: "address", indexed: true }] },
] as const;

// ==================== Campaign ABI ====================

export const CAMPAIGN_ABI = [
    { type: "function", name: "donate", inputs: [], outputs: [], stateMutability: "payable" },
    { type: "function", name: "donateERC20", inputs: [{ name: "amount", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
    { type: "function", name: "creator", inputs: [], outputs: [{ type: "address" }], stateMutability: "view" },
    { type: "function", name: "goalAmount", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "totalRaised", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "deadline", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "status", inputs: [], outputs: [{ type: "uint8" }], stateMutability: "view" },
    { type: "function", name: "donorCount", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "progressBps", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "remainingAmount", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "getMilestoneCount", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "metadataURI", inputs: [], outputs: [{ type: "string" }], stateMutability: "view" },
    { type: "function", name: "donations", inputs: [{ name: "donor", type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
    // Events
    { type: "event", name: "DonationReceived", inputs: [{ name: "donor", type: "address", indexed: true }, { name: "amount", type: "uint256", indexed: false }] },
    { type: "event", name: "MilestoneApproved", inputs: [{ name: "milestoneIndex", type: "uint256", indexed: true }, { name: "amount", type: "uint256", indexed: false }] },
] as const;

// ==================== Treasury ABI ====================

export const TREASURY_ABI = [
    { type: "function", name: "ethBalance", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "dailyLimit", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "dailySpent", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "totalMatchingDistributed", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "paused", inputs: [], outputs: [{ type: "bool" }], stateMutability: "view" },
    { type: "event", name: "DepositReceived", inputs: [{ name: "sender", type: "address", indexed: true }, { name: "amount", type: "uint256", indexed: false }] },
] as const;

// ==================== HopeGovernor ABI ====================

export const GOVERNOR_ABI = [
    { type: "function", name: "propose", inputs: [{ name: "targets", type: "address[]" }, { name: "values", type: "uint256[]" }, { name: "calldatas", type: "bytes[]" }, { name: "description", type: "string" }], outputs: [{ type: "uint256" }], stateMutability: "nonpayable" },
    { type: "function", name: "castVote", inputs: [{ name: "proposalId", type: "uint256" }, { name: "support", type: "uint8" }], outputs: [{ type: "uint256" }], stateMutability: "nonpayable" },
    { type: "function", name: "state", inputs: [{ name: "proposalId", type: "uint256" }], outputs: [{ type: "uint8" }], stateMutability: "view" },
    { type: "function", name: "proposalThreshold", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "quorum", inputs: [{ name: "blockNumber", type: "uint256" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "votingDelay", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "votingPeriod", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "event", name: "ProposalCreated", inputs: [{ name: "proposalId", type: "uint256", indexed: false }, { name: "proposer", type: "address", indexed: false }, { name: "targets", type: "address[]", indexed: false }, { name: "values", type: "uint256[]", indexed: false }, { name: "signatures", type: "string[]", indexed: false }, { name: "calldatas", type: "bytes[]", indexed: false }, { name: "voteStart", type: "uint256", indexed: false }, { name: "voteEnd", type: "uint256", indexed: false }, { name: "description", type: "string", indexed: false }] },
    { type: "event", name: "VoteCast", inputs: [{ name: "voter", type: "address", indexed: true }, { name: "proposalId", type: "uint256", indexed: false }, { name: "support", type: "uint8", indexed: false }, { name: "weight", type: "uint256", indexed: false }, { name: "reason", type: "string", indexed: false }] },
] as const;

// ==================== DonationReceipt ABI ====================

export const DONATION_RECEIPT_ABI = [
    { type: "function", name: "balanceOf", inputs: [{ name: "account", type: "address" }, { name: "id", type: "uint256" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "uri", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ type: "string" }], stateMutability: "view" },
    { type: "event", name: "DonationRecorded", inputs: [{ name: "donor", type: "address", indexed: true }, { name: "campaignId", type: "uint256", indexed: true }, { name: "amount", type: "uint256", indexed: false }, { name: "tier", type: "uint8", indexed: false }] },
] as const;

// ==================== VerifierRegistry ABI ====================

export const VERIFIER_REGISTRY_ABI = [
    { type: "function", name: "register", inputs: [{ name: "amount", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
    { type: "function", name: "requestUnstake", inputs: [], outputs: [], stateMutability: "nonpayable" },
    { type: "function", name: "unstake", inputs: [], outputs: [], stateMutability: "nonpayable" },
    { type: "function", name: "isActiveVerifier", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "bool" }], stateMutability: "view" },
    { type: "function", name: "getReputation", inputs: [{ name: "verifier", type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "activeVerifierCount", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "totalStaked", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "function", name: "MIN_STAKE", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
    { type: "event", name: "VerifierRegistered", inputs: [{ name: "verifier", type: "address", indexed: true }, { name: "stakeAmount", type: "uint256", indexed: false }] },
] as const;

// ==================== HopeAccountFactory ABI ====================

export const ACCOUNT_FACTORY_ABI = [
    { type: "function", name: "createAccount", inputs: [{ name: "owner", type: "address" }, { name: "salt", type: "uint256" }], outputs: [{ type: "address" }], stateMutability: "nonpayable" },
    { type: "function", name: "getAddress", inputs: [{ name: "owner", type: "address" }, { name: "salt", type: "uint256" }], outputs: [{ type: "address" }], stateMutability: "view" },
    { type: "function", name: "accountImplementation", inputs: [], outputs: [{ type: "address" }], stateMutability: "view" },
    { type: "event", name: "AccountCreated", inputs: [{ name: "account", type: "address", indexed: true }, { name: "owner", type: "address", indexed: true }, { name: "salt", type: "uint256", indexed: false }] },
] as const;
