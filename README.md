# HopeDAO

A decentralized mutual aid crowdfunding platform built on Ethereum smart contracts.

## Overview

HopeDAO solves the fundamental trust crisis in traditional crowdfunding by leveraging blockchain transparency, DAO governance, and milestone-based fund release.

## Architecture

```
HopeToken → HopeGovernor → HopeTimelock → Treasury
                                            ↓
                                      CampaignFactory → Campaign (per project)

VerifierRegistry (staking HOPE tokens for verification)
DonationReceipt  (soulbound ERC-1155 NFTs)
QuadraticFunding (CLR matching algorithm)
```

## Tech Stack

- **Smart Contracts**: Solidity ^0.8.28, Foundry
- **Token**: ERC-20 (HOPE governance token) with ERC20Votes
- **NFT**: Soulbound ERC-1155 donation receipts
- **Governance**: OpenZeppelin Governor with TimelockController
- **Libraries**: OpenZeppelin Contracts v5.2.0

## Smart Contracts

| Contract | Description |
|----------|-------------|
| HopeToken | ERC-20 governance token with ERC20Votes and ERC2612 |
| DonationReceipt | Soulbound ERC-1155 donation tier NFTs |
| Campaign | Milestone-based crowdfunding campaign |
| CampaignFactory | Factory with governance integration |
| Treasury | DAO treasury with ETH/ERC-20 daily limits |
| HopeGovernor | DAO governance (4% quorum, 7-day voting) |
| HopeTimelock | 48-hour execution delay |
| VerifierRegistry | Staking, slashing, reputation scoring |
| CampaignLib | Shared types and validation |
| VerificationLib | Reputation scoring library |
| QuadraticFunding | CLR matching algorithm |

## Getting Started

```bash
# Install dependencies
forge install

# Build contracts
forge build

# Run tests
forge test -vvv

# Format code
forge fmt
```

## Test Results

```
Ran 42 tests across 8 test suites
42 passed, 0 failed
```

## License

MIT
