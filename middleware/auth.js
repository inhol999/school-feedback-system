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
            `SELECT id, full_name, email, role, department_id, is_active, email_verified_at
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [req.session.user.id]
        );
        if (
            !accounts.length ||
            !accounts[0].is_active ||
            (accounts[0].role === 'user' && !accounts[0].email_verified_at)
        ) {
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

module.exports = {
    requireLogin,
    requireRole,
    requireAdmin,
    refreshSessionUser,
    ensureCsrfToken,
    verifyCsrf
};
