const bcrypt = require('bcrypt');
const db = require('../config/db');
const {
    MAX_FAILED_LOGIN_ATTEMPTS,
    LOGIN_LOCKOUT_MINUTES,
    LOGIN_LOCKED_MESSAGE,
    nextFailedLoginState
} = require('./authSecurity');

async function authenticateCredentials(email, password) {
    const normalizedEmail = String(email || '').trim().toLowerCase();

    return db.withTransaction(async connection => {
        await connection.query(
            'SELECT pg_advisory_xact_lock(hashtext(?))',
            [normalizedEmail]
        );

        const [attemptRows] = await connection.query(
            `SELECT attempts,
                    locked_until,
                    locked_until > clock_timestamp() AS is_locked,
                    GREATEST(
                        0,
                        CEIL(EXTRACT(EPOCH FROM (locked_until - clock_timestamp())))
                    )::INTEGER AS remaining_seconds
             FROM login_attempts
             WHERE email = ? AND ip_address = '*'
             FOR UPDATE`,
            [normalizedEmail]
        );
        const previous = attemptRows[0] || null;

        if (previous && previous.is_locked) {
            return {
                status: 'locked',
                remainingSeconds: Number(previous.remaining_seconds) || 1
            };
        }

        const [accounts] = await connection.query(
            `SELECT id, full_name, email, password_hash, role, department_id,
                    is_active, email_verified_at
             FROM users
             WHERE LOWER(email) = LOWER(?)
             LIMIT 1`,
            [normalizedEmail]
        );
        const account = accounts[0] || null;
        if (!account) return { status: 'invalid' };

        const passwordMatches = await bcrypt.compare(password, account.password_hash);
        const requiresVerification = account.role === 'user' && !account.email_verified_at;

        if (passwordMatches && requiresVerification) {
            return { status: 'unverified' };
        }

        if (passwordMatches && account.is_active) {
            await connection.query(
                'DELETE FROM login_attempts WHERE email = ?',
                [normalizedEmail]
            );
            return { status: 'authenticated', account };
        }

        const failedLogin = nextFailedLoginState(
            previous ? previous.attempts : 0,
            Boolean(previous && previous.locked_until)
        );
        await connection.query(
            `INSERT INTO login_attempts
                (email, ip_address, attempts, window_started_at, locked_until)
             VALUES (
                ?, '*', ?, clock_timestamp(),
                CASE WHEN ? >= ${MAX_FAILED_LOGIN_ATTEMPTS}
                     THEN clock_timestamp() + INTERVAL '${LOGIN_LOCKOUT_MINUTES} minutes'
                     ELSE NULL
                END
             )
             ON CONFLICT (email, ip_address)
             DO UPDATE SET
                attempts = EXCLUDED.attempts,
                window_started_at = CASE
                    WHEN EXCLUDED.attempts = 1 THEN clock_timestamp()
                    ELSE login_attempts.window_started_at
                END,
                locked_until = EXCLUDED.locked_until`,
            [
                normalizedEmail,
                failedLogin.attempts,
                failedLogin.attempts
            ]
        );

        if (failedLogin.locked) {
            const [lockRows] = await connection.query(
                `SELECT GREATEST(
                            1,
                            CEIL(EXTRACT(EPOCH FROM (locked_until - clock_timestamp())))
                        )::INTEGER AS remaining_seconds
                 FROM login_attempts
                 WHERE email = ? AND ip_address = '*'`,
                [normalizedEmail]
            );
            return {
                status: 'locked',
                remainingSeconds: Number(lockRows[0].remaining_seconds) || 1
            };
        }

        return { status: 'invalid' };
    });
}

module.exports = {
    authenticateCredentials,
    MAX_FAILED_LOGIN_ATTEMPTS,
    LOGIN_LOCKOUT_MINUTES,
    LOGIN_LOCKED_MESSAGE
};
