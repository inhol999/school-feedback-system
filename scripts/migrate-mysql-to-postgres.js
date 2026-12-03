require('dotenv').config();
const mysql = require('mysql2/promise');
const { Pool } = require('pg');

const TABLES = [
    'departments',
    'categories',
    'statuses',
    'users',
    'feedback',
    'feedback_history',
    'feedback_assignment_history'
];

async function main() {
    const required = ['DATABASE_URL', 'LEGACY_DB_HOST', 'LEGACY_DB_USER', 'LEGACY_DB_NAME'];
    const missing = required.filter(key => !process.env[key]);
    if (missing.length) {
        throw new Error(`Set the required migration environment variables: ${missing.join(', ')}`);
    }

    const source = await mysql.createConnection({
        host: process.env.LEGACY_DB_HOST,
        port: Number(process.env.LEGACY_DB_PORT) || 3306,
        user: process.env.LEGACY_DB_USER,
        password: process.env.LEGACY_DB_PASSWORD || '',
        database: process.env.LEGACY_DB_NAME
    });
    const target = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.PGSSL === 'true'
            ? { rejectUnauthorized: false }
            : undefined
    });

    try {
        const client = await target.connect();
        try {
            await client.query('BEGIN');
            for (const table of TABLES) {
                const [rows] = await source.query(`SELECT * FROM \`${table}\` ORDER BY id`);
                if (!rows.length) continue;

                for (const row of rows) {
                    const columns = Object.keys(row);
                    const values = columns.map(column => row[column]);
                    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');
                    await client.query(
                        `INSERT INTO "${table}" (${columns.map(column => `"${column}"`).join(', ')})
                         VALUES (${placeholders})
                         ON CONFLICT (id) DO UPDATE SET
                             ${columns.filter(column => column !== 'id')
                    .map(column => `"${column}" = EXCLUDED."${column}"`).join(', ')}`,
                        values
                    );
                }

                console.log(`Imported ${rows.length} ${table} row(s).`);
            }

            for (const table of TABLES) {
                await client.query(
                    `SELECT setval(
                        pg_get_serial_sequence('"${table}"', 'id'),
                        GREATEST(COALESCE((SELECT MAX(id) FROM "${table}"), 1), 1),
                        EXISTS (SELECT 1 FROM "${table}")
                    )`
                );
            }
            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } finally {
        await source.end();
        await target.end();
    }
}

main().catch(error => {
    console.error('MySQL to PostgreSQL data migration failed:', error.message);
    process.exitCode = 1;
});
