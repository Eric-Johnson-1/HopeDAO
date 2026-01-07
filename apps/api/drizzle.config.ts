import { defineConfig } from 'drizzle-kit';

/**
 * Drizzle Kit configuration for schema management and migration generation.
 * Uses the same DATABASE_URL as the application runtime.
 */
export default defineConfig({
    schema: './src/db/schema.ts',
    out: './drizzle',
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DATABASE_URL || 'postgres://hopedao:hopedao@localhost:5432/hopedao',
    },
    verbose: true,
    strict: true,
});
