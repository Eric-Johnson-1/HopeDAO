import { defineConfig } from 'drizzle-kit';

/**
 * Drizzle Kit configuration for database migrations and schema management.
 */
export default defineConfig({
    schema: './src/db/schema.ts',
    out: './drizzle',
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DATABASE_URL!,
    },
    verbose: true,
    strict: true,
});
