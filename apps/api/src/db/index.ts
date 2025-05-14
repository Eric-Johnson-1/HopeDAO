import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import * as schema from './schema';
import { env } from '../config/env';

/**
 * Database connection and Drizzle ORM instance.
 *
 * Uses `postgres` (porsager/postgres) — the fastest PostgreSQL client for Node.js/Bun.
 * Connection string is validated by the env config module at startup.
 */
const client = postgres(env.DATABASE_URL, {
    max: 20, // Maximum pool size
    idle_timeout: 30, // Close idle connections after 30 seconds
    prepare: true, // Enable prepared statements for performance
});

/** Drizzle ORM instance with schema for type-safe queries. */
export const db = drizzle(client, { schema });

/** Export the raw client for advanced use cases (e.g., raw SQL, transactions). */
export { client };

/**
 * Run pending database migrations on startup.
 * Ensures the DB schema is always up-to-date before serving requests.
 * Uses drizzle-kit generated migration files from the /drizzle directory.
 */
export async function runMigrations(): Promise<void> {
    const migrationClient = postgres(env.DATABASE_URL, { max: 1 });
    const migrationDb = drizzle(migrationClient);

    console.log('🗄️  Running database migrations...');
    try {
        await migrate(migrationDb, { migrationsFolder: './drizzle' });
        console.log('🗄️  Migrations complete.');
    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    } finally {
        await migrationClient.end();
    }
}
