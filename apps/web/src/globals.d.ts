/**
 * Global type declarations for environment variables.
 * Ensures type safety when accessing `process.env` values.
 */

declare namespace NodeJS {
  interface ProcessEnv {
    // ==================== Web Frontend ====================

    /** WalletConnect project ID for wallet connections. */
    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: string;

    /** Base Sepolia RPC URL (public fallback). */
    NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL?: string;

    /** Base Mainnet RPC URL (public fallback). */
    NEXT_PUBLIC_BASE_RPC_URL?: string;

    /** Backend API URL. */
    NEXT_PUBLIC_API_URL?: string;

    // ==================== Backend API ====================

    /** Server port (default: 3001). */
    PORT?: string;

    /** PostgreSQL connection string. */
    DATABASE_URL: string;

    /** Node environment. */
    NODE_ENV: "development" | "production" | "test";

    // ==================== Contracts ====================

    /** Private key for contract deployment (NEVER commit). */
    DEPLOYER_PRIVATE_KEY?: string;

    /** Guardian multisig address. */
    GUARDIAN_ADDRESS?: string;

    /** ERC-4337 EntryPoint address. */
    ENTRYPOINT_ADDRESS?: string;

    /** RPC URL for Base Sepolia testnet. */
    BASE_SEPOLIA_RPC_URL?: string;

    /** RPC URL for Base mainnet. */
    BASE_RPC_URL?: string;

    /** Basescan API key for contract verification. */
    BASESCAN_API_KEY?: string;
  }
}
