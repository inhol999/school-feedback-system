require('dotenv').config();
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set to connect to PostgreSQL.');
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DB_POOL_SIZE) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ssl: process.env.PGSSL === 'true'
        ? { rejectUnauthorized: false }
        : undefined
});

// An idle client can lose its connection (database restart, network drop).
// Without this listener, pg re-emits the error and the whole server exits.
pool.on('error', (error) => {
    console.error('Idle PostgreSQL client error:', error.message);
});

function compileQuery(sql, params = []) {
    let index = 0;
    const text = sql.replace(/\?/g, () => {
        index += 1;
        return `$${index}`;
    });

    if (index !== params.length) {
        throw new Error(`SQL placeholder count (${index}) does not match parameter count (${params.length}).`);
    }

    return { text, values: params };
}

async function queryWith(client, sql, params = []) {
    const compiled = compileQuery(sql, params);
    const result = await client.query(compiled.text, compiled.values);

    if (result.command === 'SELECT') {
        return [result.rows, result.fields];
    }

    return [{
        affectedRows: result.rowCount,
        insertId: result.rows[0] ? result.rows[0].id : undefined
    }, result.rows];
}

async function withTransaction(work) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await work({ query: (sql, params) => queryWith(client, sql, params) });
        await client.query('COMMIT');
        return result;
    } catch (error) {
        try {
            await client.query('ROLLBACK');
        } catch (rollbackError) {
            console.error('Rollback failed:', rollbackError.message);
        }
        throw normalizeError(error);
    } finally {
        client.release();
    }
}

function normalizeError(error) {
    if (error && error.code === '23505') error.code = 'ER_DUP_ENTRY';
    if (error && error.code === '23503') error.code = 'ER_NO_REFERENCED_ROW_2';
    return error;
}

async function checkConnection() {
    try {
        await pool.query('SELECT 1');
        console.log('Connected to PostgreSQL database.');
        return true;
    } catch (error) {
        console.error('Database connection failed:', error.message);
        return false;
    }
}

module.exports = {
    pool,
    query: async (sql, params = []) => {
        try {
            return await queryWith(pool, sql, params);
        } catch (error) {
            throw normalizeError(error);
        }
    },
    withTransaction,
    checkConnection
};
