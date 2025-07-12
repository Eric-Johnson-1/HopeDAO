/**
 * @module useContracts
 * @description Type-safe React hooks for reading and writing to HopeDAO smart contracts.
 *
 * Uses Wagmi's `useReadContract` / `useWriteContract` under the hood.
 * All hooks are chain-aware and use addresses from the central config.
 */

import { useReadContract, useWriteContract, useAccount, useChainId } from "wagmi";
import { type Address, type Hash, parseEther, formatEther } from "viem";
import { getContractAddresses } from "@/lib/wagmi";

/** Explicit return type for write-contract hooks (avoids wagmi/core type portability issues). */
interface WriteContractHookResult {
    data: Hash | undefined;
    error: Error | null;
    isPending: boolean;
    isSuccess: boolean;
    isError: boolean;
    reset: () => void;
}
import {
    HOPE_TOKEN_ABI,
    CAMPAIGN_FACTORY_ABI,
    CAMPAIGN_ABI,
    TREASURY_ABI,
    GOVERNOR_ABI,
    ACCOUNT_FACTORY_ABI,
} from "./abis";

// ==================== Address Helper ====================

/**
 * Hook that returns current chain's contract addresses.
 */
export function useContractAddresses() {
    const chainId = useChainId();
    return getContractAddresses(chainId);
}

// ==================== HOPE Token Hooks ====================

/** Read current user's HOPE token balance. */
export function useHopeBalance() {
    const { address } = useAccount();
    const addresses = useContractAddresses();

    return useReadContract({
        address: addresses?.hopeToken,
        abi: HOPE_TOKEN_ABI,
        functionName: "balanceOf",
        args: address ? [address] : undefined,
        query: { enabled: !!address && !!addresses },
    });
}

/** Read current user's voting power. */
export function useVotingPower() {
    const { address } = useAccount();
    const addresses = useContractAddresses();

    return useReadContract({
        address: addresses?.hopeToken,
        abi: HOPE_TOKEN_ABI,
        functionName: "getVotes",
        args: address ? [address] : undefined,
        query: { enabled: !!address && !!addresses },
    });
}

// ==================== Campaign Hooks ====================

/** Read total campaign count from factory. */
export function useCampaignCount() {
    const addresses = useContractAddresses();

    return useReadContract({
        address: addresses?.campaignFactory,
        abi: CAMPAIGN_FACTORY_ABI,
        functionName: "getCampaignCount",
        query: { enabled: !!addresses },
    });
}

/** Read campaign details by contract address. */
export function useCampaignDetails(campaignAddress?: Address) {
    const totalRaised = useReadContract({
        address: campaignAddress,
        abi: CAMPAIGN_ABI,
        functionName: "totalRaised",
        query: { enabled: !!campaignAddress },
    });

    const goalAmount = useReadContract({
        address: campaignAddress,
        abi: CAMPAIGN_ABI,
        functionName: "goalAmount",
        query: { enabled: !!campaignAddress },
    });

    const status = useReadContract({
        address: campaignAddress,
        abi: CAMPAIGN_ABI,
        functionName: "status",
        query: { enabled: !!campaignAddress },
    });

    const donorCount = useReadContract({
        address: campaignAddress,
        abi: CAMPAIGN_ABI,
        functionName: "donorCount",
        query: { enabled: !!campaignAddress },
    });

    const progress = useReadContract({
        address: campaignAddress,
        abi: CAMPAIGN_ABI,
        functionName: "progressBps",
        query: { enabled: !!campaignAddress },
    });

    return { totalRaised, goalAmount, status, donorCount, progress };
}

/** Donate ETH to a campaign. */
export function useDonate(): WriteContractHookResult & { donate: (campaignAddress: Address, amountEth: string) => void } {
    const writeContractResult = useWriteContract();

    const donate = (campaignAddress: Address, amountEth: string) => {
        writeContractResult.writeContract({
            address: campaignAddress,
            abi: CAMPAIGN_ABI,
            functionName: "donate",
            value: parseEther(amountEth),
        });
    };

    return {
        donate,
        data: writeContractResult.data,
        error: writeContractResult.error,
        isPending: writeContractResult.isPending,
        isSuccess: writeContractResult.isSuccess,
        isError: writeContractResult.isError,
        reset: writeContractResult.reset,
    };
}

// ==================== Governance Hooks ====================

/** Cast a vote on a proposal. */
export function useCastVote(): WriteContractHookResult & { castVote: (proposalId: bigint, support: 0 | 1 | 2) => void } {
    const writeContractResult = useWriteContract();
    const addresses = useContractAddresses();

    const castVote = (proposalId: bigint, support: 0 | 1 | 2) => {
        if (!addresses) return;
        writeContractResult.writeContract({
            address: addresses.governor,
            abi: GOVERNOR_ABI,
            functionName: "castVote",
            args: [proposalId, support],
        });
    };

    return {
        castVote,
        data: writeContractResult.data,
        error: writeContractResult.error,
        isPending: writeContractResult.isPending,
        isSuccess: writeContractResult.isSuccess,
        isError: writeContractResult.isError,
        reset: writeContractResult.reset,
    };
}

// ==================== Treasury Hooks ====================

/** Read treasury balance (as ETH string). */
export function useTreasuryBalance() {
    const addresses = useContractAddresses();

    const result = useReadContract({
        address: addresses?.treasury,
        abi: TREASURY_ABI,
        functionName: "ethBalance",
        query: { enabled: !!addresses },
    });

    return {
        ...result,
        formatted: result.data ? formatEther(result.data as bigint) : "0",
    };
}

// ==================== Account Factory Hooks ====================

/** Predict a smart account address for a given owner + salt. */
export function useSmartAccountAddress(owner?: Address, salt?: bigint) {
    const addresses = useContractAddresses();

    return useReadContract({
        address: addresses?.accountFactory,
        abi: ACCOUNT_FACTORY_ABI,
        functionName: "getAddress",
        args: owner && salt !== undefined ? [owner, salt] : undefined,
        query: { enabled: !!owner && salt !== undefined && !!addresses },
    });
}

// ==================== Re-exports ====================

export { parseEther, formatEther } from "viem";
