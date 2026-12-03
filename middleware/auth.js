const crypto = require('crypto');
const db = require('../config/db');

function renderDenied(res, status, title, message) {
    return res.status(status).render('error', { code: status, title, message });
}

function requireLogin(req, res, next) {
    if (!req.session.user) return res.redirect('/auth/login');
    next();
}

function requireRole(...roles) {
    return (req, res, next) => {
        const user = req.session.user;
        if (!user) return res.redirect('/auth/login');
        if (!roles.includes(user.role)) {
            return renderDenied(
                res,
                403,
                'Access denied',
                'Your account does not have permission to open this page.'
            );
        }
        next();
    };
}

const requireAdmin = requireRole('admin');

async function refreshSessionUser(req, res, next) {
    if (!req.session || !req.session.user) return next();

    try {
        const [accounts] = await db.query(
            `SELECT id, full_name, email, role, department_id, is_active
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [req.session.user.id]
        );
        if (!accounts.length || !accounts[0].is_active) {
            return req.session.destroy(error => {
                if (error) return next(error);
                res.clearCookie('school_feedback.sid');
                next();
            });
        }
        req.session.user = accounts[0];
        next();
    } catch (error) {
        next(error);
    }
}

function verifyCsrf(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (req.is('multipart/form-data')) return next();

    const sent = Buffer.from(String((req.body && req.body._csrf) || ''));
    const expected = Buffer.from(String(req.session && req.session.csrfToken || ''));
    const valid = sent.length > 0 &&
        sent.length === expected.length &&
        crypto.timingSafeEqual(sent, expected);

    if (!valid) {
        return renderDenied(
            res,
            403,
            'Session check failed',
            'Your form could not be verified. Go back, refresh the page, and try again.'
        );
    }
    next();
}

function ensureCsrfToken(req) {
    if (req.session && !req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(24).toString('hex');
    }
}

const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

async function loginLockedFor(req, email) {
    const [rows] = await db.query(
        `SELECT MAX(locked_until) AS locked_until
         FROM login_attempts
         WHERE email = ? AND ip_address IN (?, '*')`,
        [String(email || '').toLowerCase(), String(req.ip || 'unknown')]
    );
    const until = rows[0] && rows[0].locked_until
        ? new Date(rows[0].locked_until).getTime()
        : 0;
    return until > Date.now() ? Math.ceil((until - Date.now()) / 60000) : 0;
}

async function recordFailedLogin(req, email) {
    const normalizedEmail = String(email || '').toLowerCase();
    const addresses = [String(req.ip || 'unknown'), '*'];

    await db.withTransaction(async connection => {
        await connection.query(
            'SELECT pg_advisory_xact_lock(hashtext(?))',
            [normalizedEmail]
        );
        for (const address of addresses) {
            const [rows] = await connection.query(
                `SELECT attempts, window_started_at
                 FROM login_attempts
                 WHERE email = ? AND ip_address = ?
                 FOR UPDATE`,
                [normalizedEmail, address]
            );
            const previous = rows[0];
            const expired = !previous ||
                Date.now() - new Date(previous.window_started_at).getTime() >= LOCK_MS;
            const attempts = expired ? 1 : Number(previous.attempts) + 1;
            const startedAt = expired ? new Date() : previous.window_started_at;
            const lockedUntil = attempts >= MAX_ATTEMPTS
                ? new Date(Date.now() + LOCK_MS)
                : null;

            await connection.query(
                `INSERT INTO login_attempts
                    (email, ip_address, attempts, window_started_at, locked_until)
                 VALUES (?, ?, ?, ?, ?)
                 ON CONFLICT (email, ip_address)
                 DO UPDATE SET attempts = EXCLUDED.attempts,
                               window_started_at = EXCLUDED.window_started_at,
                               locked_until = EXCLUDED.locked_until`,
                [normalizedEmail, address, attempts, startedAt, lockedUntil]
            );
        }
    });
}

async function clearFailedLogins(req, email) {
    await db.query(
        `DELETE FROM login_attempts
         WHERE email = ? AND ip_address IN (?, '*')`,
        [String(email || '').toLowerCase(), String(req.ip || 'unknown')]
    );
}

module.exports = {
    requireLogin,
    requireRole,
    requireAdmin,
    refreshSessionUser,
    ensureCsrfToken,
    verifyCsrf,
    loginLockedFor,
    recordFailedLogin,
    clearFailedLogins
};
