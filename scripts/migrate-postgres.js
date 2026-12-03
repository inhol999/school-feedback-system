require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function main() {
    if (!process.env.DATABASE_URL) {
        throw new Error('DATABASE_URL must be set before running migrations.');
    }

    const client = new Client({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.PGSSL === 'true'
            ? { rejectUnauthorized: false }
            : undefined
    });
    const migrationDirectory = path.join(__dirname, '..', 'database', 'migrations');
    const migrations = fs.readdirSync(migrationDirectory)
        .filter(file => /^POSTGRES_.*\.sql$/i.test(file))
        .sort();

    await client.connect();
    try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version VARCHAR(255) PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);

        for (const version of migrations) {
            const existing = await client.query(
                'SELECT version FROM schema_migrations WHERE version = $1',
                [version]
            );
            if (existing.rowCount) continue;

            const sql = fs.readFileSync(path.join(migrationDirectory, version), 'utf8');
            await client.query('BEGIN');
            try {
                await client.query(sql);
                await client.query(
                    'INSERT INTO schema_migrations (version) VALUES ($1)',
                    [version]
                );
                await client.query('COMMIT');
                console.log(`Applied ${version}`);
            } catch (error) {
                await client.query('ROLLBACK');
                throw error;
            }
        }
    } finally {
        await client.end();
    }
}

main().catch(error => {
    console.error('PostgreSQL migration failed:', error.message);
    process.exitCode = 1;
});
