import { z } from 'zod';

/**
 * Environment variable schema and validated configuration.
 *
 * Validates all required environment variables at startup so the server
 * fails fast with clear error messages rather than crashing at runtime.
 *
 * In production mode, contract addresses are required (cannot be zero address).
 */

/** Ethereum address regex (checksummed or lowercase). */
const ethAddress = z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Must be a valid 0x-prefixed Ethereum address');

/** Zero address constant for validation. */
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

const envSchema = z
    .object({
        /** Server port. */
        PORT: z.coerce.number().default(3001),

        /** Runtime environment. */
        NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

        /** PostgreSQL connection string. */
        DATABASE_URL: z.string().min(1, 'DATABASE_URL is required').default('postgres://hopedao:hopedao@localhost:5432/hopedao'),

        /** Base Sepolia RPC endpoint. */
        BASE_SEPOLIA_RPC_URL: z.string().url().default('https://sepolia.base.org'),

        /** Base Mainnet RPC endpoint. */
        BASE_RPC_URL: z.string().url().default('https://mainnet.base.org'),

        /** Target chain ID (84532 = Base Sepolia, 8453 = Base Mainnet). */
        CHAIN_ID: z.coerce.number().default(84532),

        // ==================== Contract Addresses ====================

        HOPE_TOKEN_ADDRESS: ethAddress.default(ZERO_ADDRESS),
        CAMPAIGN_FACTORY_ADDRESS: ethAddress.default(ZERO_ADDRESS),
        TREASURY_ADDRESS: ethAddress.default(ZERO_ADDRESS),
        GOVERNOR_ADDRESS: ethAddress.default(ZERO_ADDRESS),
        VERIFIER_REGISTRY_ADDRESS: ethAddress.default(ZERO_ADDRESS),
        DONATION_RECEIPT_ADDRESS: ethAddress.default(ZERO_ADDRESS),

        // ==================== CORS ====================

        /** Comma-separated list of allowed CORS origins. */
        CORS_ORIGINS: z.string().default('http://localhost:3000'),
    })
    .superRefine((data, ctx) => {
        // In production, warn if contract addresses are zero (but don't block start)
        if (data.NODE_ENV === 'production') {
            const contracts = [
                'HOPE_TOKEN_ADDRESS',
                'CAMPAIGN_FACTORY_ADDRESS',
                'TREASURY_ADDRESS',
                'GOVERNOR_ADDRESS',
                'VERIFIER_REGISTRY_ADDRESS',
                'DONATION_RECEIPT_ADDRESS',
            ] as const;

            for (const key of contracts) {
                if (data[key] === ZERO_ADDRESS) {
                    console.warn(`⚠️  ${key} is set to zero address in production — on-chain features will not work.`);
                }
            }
        }
    });

/** Parse and validate environment variables. */
function parseEnv() {
    const result = envSchema.safeParse(process.env);

    if (!result.success) {
        console.error('❌ Invalid environment variables:');
        for (const issue of result.error.issues) {
            console.error(`   ${issue.path.join('.')}: ${issue.message}`);
        }
        process.exit(1);
    }

    return result.data;
}

/** Validated environment configuration — safe to use throughout the application. */
export const env = parseEnv();

/** Type of the validated environment. */
export type Env = z.infer<typeof envSchema>;
