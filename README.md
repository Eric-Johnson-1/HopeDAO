# HopeDAO

A decentralized mutual aid crowdfunding platform built on Ethereum smart contracts.

## Overview

HopeDAO aims to create a transparent and trustworthy crowdfunding system where:
- Every donation is traceable on-chain
- Funds are released based on verified milestones
- Community governance ensures accountability

## Architecture

```
HopeToken → HopeGovernor → HopeTimelock → Treasury
                                            ↓
                                      CampaignFactory → Campaign (per project)

VerifierRegistry (staking HOPE tokens for verification)
DonationReceipt  (soulbound ERC-1155 NFTs)
```

## Tech Stack

- **Smart Contracts**: Solidity ^0.8.24, Hardhat
- **Token**: ERC-20 (HOPE governance token) with ERC20Votes
- **NFT**: Soulbound ERC-1155 donation receipts
- **Governance**: OpenZeppelin Governor with TimelockController
- **Libraries**: OpenZeppelin Contracts v5

## Smart Contracts

| Contract | Description |
|----------|-------------|
| HopeToken | ERC-20 governance token with voting |
| DonationReceipt | Soulbound ERC-1155 donation NFTs |
| Campaign | Individual crowdfunding campaign |
| CampaignFactory | Factory for campaign deployment |
| Treasury | DAO treasury with daily limits |
| HopeGovernor | DAO governance (OZ Governor) |
| HopeTimelock | 48-hour execution delay |
| VerifierRegistry | Verifier staking and reputation |

## Getting Started

```bash
npm install
npx hardhat compile
npx hardhat test
```

## License

MIT
