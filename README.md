# HopeDAO

Decentralized Mutual Aid Crowdfunding DAO Platform.

> Transparent · Community-Governed · Milestone-Based · Gasless Onboarding

## Overview

HopeDAO solves the fundamental trust crisis in traditional crowdfunding by leveraging blockchain transparency, DAO governance, and milestone-based fund release.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│ HopeToken   │────▶│ HopeGovernor │────▶│ HopeTimelock│
└─────────────┘     └──────────────┘     └─────────────┘
         │                                       │
         ▼                                       ▼
┌─────────────────┐                    ┌──────────────┐
│VerifierRegistry │                    │  Treasury    │
└─────────────────┘                    └──────────────┘
                                              │
                                              ▼
                                     ┌──────────────────┐
                                     │ CampaignFactory  │
                                     └──────────────────┘
                                              │
                                              ▼
                                     ┌──────────────────┐
                                     │    Campaign      │
                                     └──────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Contracts | Solidity 0.8.28, Foundry, OpenZeppelin v5.2.0 |
| Backend | Bun, Hono, Drizzle ORM, PostgreSQL |
| Frontend | Next.js 15, React 19, Tailwind CSS v4 |
| Blockchain | Wagmi v2, Viem, RainbowKit |
| DevOps | Turborepo, Docker, GitHub Actions |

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
| HopeAccount | ERC-4337 smart account with ERC-7821 batching |
| HopeAccountFactory | Deterministic CREATE2 account deployment |
| HopePaymaster | Gas sponsorship for DAO operations |

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) >= 1.2.0
- [Foundry](https://book.getfoundry.sh/getting-started/installation)

### Development

```bash
# Install dependencies
bun install

# Build all
bun run build

# Run contract tests
cd packages/contracts && forge test -vvv

# Run API dev server
cd apps/api && bun run dev

# Run frontend dev server
cd apps/web && bun run dev
```

## Monorepo Structure

```
hopedao/
├── apps/
│   ├── api/          # Bun + Hono backend
│   └── web/          # Next.js 15 frontend
├── packages/
│   ├── contracts/    # Foundry smart contracts
│   └── tsconfig/     # Shared TypeScript configs
├── turbo.json
└── package.json
```

## Test Results

```
Ran 108 tests across 10 test suites
108 passed, 0 failed
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/campaigns` | List campaigns |
| GET | `/api/campaigns/:id` | Campaign details |
| GET | `/api/governance/proposals` | List proposals |
| GET | `/api/analytics/overview` | Platform stats |
| GET | `/api/token/info` | HOPE token info |
| GET | `/api/verifiers` | List verifiers |

## License

MIT
